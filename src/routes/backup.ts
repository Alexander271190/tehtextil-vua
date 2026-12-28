import { Router, type Request, type Response, type NextFunction } from 'express'
import * as db from '../db'
import { withTransaction, tQueryRows, tExec } from '../utils/db-helper'
import { authenticate, requirePermission } from '../middleware/auth'
import { logAction } from '../utils/audit'
import { invalidateSettingsCache } from '../utils/settings-cache'

const r = Router()
r.use(authenticate, requirePermission('backup.manage'))

const CONTENT_TABLES = [
  'categories', 'products', 'slides', 'pages', 'notices',
  'roles', 'permissions', 'role_permissions', 'users', 'orders',
] as const

const SAFE_COL = /^[a-z_][a-z0-9_]*$/i

// 🐛 FIX: TIMESTAMP-колонки из JSON приходят в ISO формате ('2026-12-18T08:07:08.000Z')
// MySQL не принимает ISO → конвертируем в 'YYYY-MM-DD HH:MM:SS' (UTC)
function isoToMysql(v: unknown): unknown {
  if (typeof v !== 'string') return v
  // ISO 8601: YYYY-MM-DDTHH:MM...
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(v)) {
    const d = new Date(v)
    if (!isNaN(d.getTime())) {
      const pad = (n: number) => String(n).padStart(2, '0')
      return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())} ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`
    }
  }
  return v
}

r.get('/export', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const tables = ['categories','products','slides','notices','settings','pages',
      'orders','roles','permissions','role_permissions','users']
    const out: Record<string, any> = {}
    for (const t of tables) {
      const rows = await db.queryRows(`SELECT * FROM \`${t}\``)
      // 🐛 FIX: убрали удаление password_hash — бэкап должен восстанавливать
      // пользователей полностью (иначе после import войти нельзя).
      // Эндпоинт защищён `backup.manage` (только суперадмин).
      out[t] = rows
    }
    res.json(out)
  } catch (e) { next(e) }
})

r.post('/import', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const data = req.body || {}
    if (!data.settings) { res.status(400).json({ error: 'Формат неверный' }); return }

    const imported: string[] = []
    await withTransaction(async (conn) => {
      for (const t of CONTENT_TABLES) {
        const rows = data[t]
        if (!Array.isArray(rows) || !rows.length) continue
        for (const row of rows) {
          // Защита от slug-конфликта в products
          if (t === 'products' && row.slug) {
            const dup = await tQueryRows<{ id: string }>(
              conn, 'SELECT id FROM products WHERE slug=? AND id<>?', [row.slug, row.id]
            )
            if (dup.length) {
              console.warn('[import] slug conflict, skip:', row.id, row.slug)
              continue
            }
          }
          const cols = Object.keys(row).filter(c => SAFE_COL.test(c))
          if (!cols.length) continue

          // 🐛 FIX: JSON-колонки из бэкапа могут прийти массивами → mysql2 раскроет → count mismatch
          const JSON_COLS = new Set(['specs', 'gallery'])
          const vals = cols.map(c => {
           const v = row[c]
           // JSON-колонки: array → string (иначе mysql2 раскроет → count mismatch)
           if (JSON_COLS.has(c) && v != null && typeof v !== 'string') return JSON.stringify(v)
           // TIMESTAMP: ISO → MySQL datetime
          return isoToMysql(v)
        })

          const placeholders = cols.map(() => '?').join(',')
          const updates = cols.map(c => `\`${c}\`=VALUES(\`${c}\`)`).join(',')
          await tExec(
            conn,
            `INSERT INTO \`${t}\` (${cols.map(c => `\`${c}\``).join(',')}) VALUES (${placeholders})
             ON DUPLICATE KEY UPDATE ${updates}`,
            vals
          )
        }
        imported.push(t)
      }
      for (const [k, v] of Object.entries(data.settings || {})) {
        await tExec(
          conn,
          'INSERT INTO settings (setting_key,setting_value) VALUES (?,?) ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value)',
          [k, JSON.stringify(v)]
        )
      }
      imported.push('settings')
    })

    invalidateSettingsCache()
    await logAction(req.user, 'Импорт бэкапа', imported.join(','), req.ip)
    res.json({ ok: true, imported })
  } catch (e) { next(e) }
})

export default r
