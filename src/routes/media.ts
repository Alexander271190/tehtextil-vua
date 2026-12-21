import { Router, type Request, type Response, type NextFunction } from 'express'
import fs from 'fs'
import path from 'path'
import * as db from '../db'
import { authenticate, requirePermission } from '../middleware/auth'
import { logAction } from '../utils/audit'
import type { MediaItem } from '../types'

const r = Router()
r.use(authenticate)

r.get('/', requirePermission('media.manage'), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { q, page = 1, limit = 60 } = req.query
    const p = Math.max(1, Number(page))
    const lim = Math.min(200, Number(limit) || 60)
    const conds: string[] = []
    const params: any[] = []
    if (q) { conds.push('(original_name LIKE ? OR alt LIKE ?)'); params.push(`%${q}%`, `%${q}%`) }
    const where = conds.length ? 'WHERE ' + conds.join(' AND ') : ''
    const rows = await db.queryRows<MediaItem>(
      `SELECT * FROM media ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, lim, (p - 1) * lim]
    )
    res.json(rows)
  } catch (e) { next(e) }
})

r.patch('/:id', requirePermission('media.manage'), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { alt = '' } = req.body || {}
    await db.queryExec('UPDATE media SET alt=? WHERE id=?', [alt, req.params.id])
    res.json({ ok: true })
  } catch (e) { next(e) }
})

r.delete('/:id', requirePermission('media.manage'), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rows = await db.queryRows<MediaItem>('SELECT * FROM media WHERE id=?', [req.params.id])
    if (!rows.length) { res.status(404).json({ error: 'Не найден' }); return }
    const m = rows[0]
    const url = m.url

    const [usedP] = await db.queryRows<{ c: number }>(
      'SELECT COUNT(*) c FROM products WHERE image=? OR JSON_CONTAINS(COALESCE(gallery,"[]"), JSON_QUOTE(?))',
      [url, url]
    )
    const [usedS] = await db.queryRows<{ c: number }>('SELECT COUNT(*) c FROM slides WHERE image=?', [url])
    const [usedG] = await db.queryRows<{ c: number }>(
      'SELECT COUNT(*) c FROM settings WHERE setting_key IN ("general","tech") AND setting_value LIKE ?',
      [`%${url}%`]
    )
    const total = Number(usedP.c) + Number(usedS.c) + Number(usedG.c)
    if (total > 0) { res.status(409).json({ error: 'Файл используется на сайте' }); return }

    try {
      fs.unlinkSync(path.join(__dirname, '..', '..', 'frontend', 'uploads', m.filename))
    } catch {}

    await db.queryExec('DELETE FROM media WHERE id=?', [req.params.id])
    await logAction(req.user, 'Удаление медиа', m.original_name || m.filename, req.ip)
    res.json({ ok: true })
  } catch (e) { next(e) }
})

export default r
