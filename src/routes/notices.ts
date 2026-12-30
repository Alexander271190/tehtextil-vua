import { Router, type Request, type Response, type NextFunction } from 'express'
import * as db from '../db'
import { authenticate, requirePermission } from '../middleware/auth'
import { logAction } from '../utils/audit'
import type { Notice } from '../types'

const r = Router()

const SLOTS = ['topbar-bottom', 'header-bottom', 'footer-top'] as const
const PAGES = ['all', 'home', 'catalog', 'product', 'page'] as const
const WEIGHTS = ['400', '500', '600', '700'] as const
const SIZES = [12, 13, 14, 15] as const
const HEX = /^#[0-9a-fA-F]{3,6}$/
const URL_RE = /^(\/|https?:\/\/|mailto:|tel:)/
// 🐛 fix: валидируем даты. Принимаем 'YYYY-MM-DD HH:MM:SS' или 'YYYY-MM-DDTHH:MM' (datetime-local)
const SQL_DT = /^\d{4}-\d{2}-\d{2}([ T]\d{2}:\d{2}(:\d{2})?)?$/

function normalizeDate(v: unknown): string | null {
  if (v === null || v === undefined || v === '') return null
  const s = String(v).trim()
  if (!SQL_DT.test(s)) {
    throw Object.assign(new Error('Неверный формат даты'), { status: 400, code: 'invalid_date' })
  }
  // 'YYYY-MM-DDTHH:MM' → 'YYYY-MM-DD HH:MM:00'
  if (s.includes('T')) {
    const [d, t] = s.split('T')
    const parts = t.split(':')
    const hh = parts[0] || '00'
    const mm = parts[1] || '00'
    return `${d} ${hh}:${mm}:00`
  }
  return s
}

function validate(body: Record<string, any>): Record<string, any> {
  const o: Record<string, any> = {}
  if ('title' in body) o.title = String(body.title || '').trim().slice(0, 255) || null
  if ('text' in body) {
    o.text = String(body.text || '').trim()
    if (!o.text) throw Object.assign(new Error('Текст обязателен'), { status: 400, code: 'text_required' })
  }
  if ('right_text' in body) o.right_text = String(body.right_text || '').trim().slice(0, 500) || null
  if ('slot' in body) {
    if (!SLOTS.includes(body.slot)) throw Object.assign(new Error('Неверное расположение'), { status: 400, code: 'invalid_slot' })
    o.slot = body.slot
  }
  if ('pages' in body) {
    if (!PAGES.includes(body.pages)) throw Object.assign(new Error('Неверная страница'), { status: 400, code: 'invalid_pages' })
    o.pages = body.pages
  }
  for (const [k, def] of [['bg_color', '#fff8e6'], ['text_color', '#6b4e00']] as const) {
    if (k in body) {
      if (body[k] && !HEX.test(body[k])) throw Object.assign(new Error('Неверный цвет'), { status: 400, code: 'invalid_color' })
      o[k] = body[k] || def
    }
  }
  if ('border_color' in body) {
    if (body.border_color && !HEX.test(body.border_color)) {
      throw Object.assign(new Error('Неверный цвет рамки'), { status: 400, code: 'invalid_color' })
    }
    o.border_color = body.border_color || null
  }
  if ('font_weight' in body) {
    if (!(WEIGHTS as readonly string[]).includes(String(body.font_weight))) {
      throw Object.assign(new Error('Неверный шрифт'), { status: 400, code: 'invalid_font' })
    }
    o.font_weight = String(body.font_weight)
  }
  if ('font_size' in body) {
    if (!SIZES.includes(Number(body.font_size) as any)) {
      throw Object.assign(new Error('Неверный размер'), { status: 400, code: 'invalid_size' })
    }
    o.font_size = Number(body.font_size)
  }
  if ('link_text' in body) o.link_text = String(body.link_text || '').trim().slice(0, 255) || null
  if ('link_url' in body) {
    const u = String(body.link_url || '').trim()
    if (u && !URL_RE.test(u)) throw Object.assign(new Error('Неверный URL'), { status: 400, code: 'invalid_url' })
    o.link_url = u || null
  }
  if ('enabled' in body) o.enabled = body.enabled ? 1 : 0
  if ('starts_at' in body) o.starts_at = normalizeDate(body.starts_at)
  if ('ends_at' in body) o.ends_at = normalizeDate(body.ends_at)
  return o
}

r.post('/', authenticate, requirePermission('content.edit'), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const d = validate(req.body || {})
    if (!d.text) { res.status(400).json({ error: 'Текст обязателен', code: 'text_required' }); return }
    d.slot = d.slot || 'topbar-bottom'
    d.pages = d.pages || 'all'
    d.id = 'n_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)
    const [m] = await db.queryRows<{ m: number }>('SELECT COALESCE(MAX(sort_order),0) m FROM notices')
    d.sort_order = Number(m.m) + 1
    const cols = Object.keys(d)
    await db.queryExec(
      `INSERT INTO notices (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`,
      cols.map(c => d[c])
    )
    await logAction(req.user, 'Создание плашки', d.text.slice(0, 60), req.ip)
    res.json({ id: d.id })
    } catch (e) { next(e) }
})

r.put('/:id', authenticate, requirePermission('content.edit'), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rows = await db.queryRows<Notice>('SELECT * FROM notices WHERE id=?', [req.params.id])
    if (!rows.length) { res.status(404).json({ error: 'Не найдена', code: 'not_found' }); return }
    const d = validate(req.body || {})
    const cols = Object.keys(d)
    if (!cols.length) { res.status(400).json({ error: 'Нет полей', code: 'no_fields' }); return }
    await db.queryExec(
      `UPDATE notices SET ${cols.map(c => c + '=?').join(', ')} WHERE id=?`,
      [...cols.map(c => d[c]), req.params.id]
    )
    await logAction(req.user, 'Изменение плашки', (d.text || rows[0].text).slice(0, 60), req.ip)
    res.json({ ok: true })
    } catch (e) { next(e) }
})

r.delete('/:id', authenticate, requirePermission('content.edit'), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rows = await db.queryRows<{ text: string }>('SELECT text FROM notices WHERE id=?', [req.params.id])
    if (!rows.length) { res.status(404).json({ error: 'Не найдена', code: 'not_found' }); return }
    await db.queryExec('DELETE FROM notices WHERE id=?', [req.params.id])
    await logAction(req.user, 'Удаление плашки', rows[0].text.slice(0, 60), req.ip)
    res.json({ ok: true })
    } catch (e) { next(e) }
})

r.post('/reorder', authenticate, requirePermission('content.edit'), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const ids: string[] = Array.isArray(req.body?.ids) ? req.body.ids : []
    if (!ids.length) { res.status(400).json({ error: 'ids обязательны', code: 'ids_required' }); return }
    for (let i = 0; i < ids.length; i++) {
      await db.queryExec('UPDATE notices SET sort_order=? WHERE id=?', [i + 1, ids[i]])
    }
    await logAction(req.user, 'Порядок плашек', `${ids.length} шт`, req.ip)
    res.json({ ok: true })
    } catch (e) { next(e) }
})

export default r
