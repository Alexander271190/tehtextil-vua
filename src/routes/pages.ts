import { Router, type Request, type Response, type NextFunction } from 'express'
import * as db from '../db'
import { authenticate, requirePermission } from '../middleware/auth'
import { uniqueSlug } from '../utils/slug'
import { logAction } from '../utils/audit'
import sanitize from '../utils/sanitizeHtml'
import type { Page } from '../types'

const r = Router()

const RESERVED = ['api', 'admin', 'uploads', 'assets', 'tovar', 'katalog', 'p', 'cart', 'order']

function checkReserved(slug: string): void {
  if (RESERVED.includes(slug)) {
    throw Object.assign(new Error('Этот адрес зарезервирован системой'), {
      status: 400,
      code: 'reserved_slug',
    })
  }
}

const _publicGet = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rows = await db.queryRows<Page>('SELECT * FROM pages WHERE slug=? AND active=1', [req.params.slug])
    if (!rows.length) { res.status(404).json({ error: 'Не найдена', code: 'not_found' }); return }
    res.json(rows[0])
  } catch (e) { next(e) }
}
r.get('/public/:slug', _publicGet)
r.get('/:slug', _publicGet)

r.get('/', authenticate, requirePermission('pages.edit'), async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    res.json(await db.queryRows('SELECT * FROM pages ORDER BY sort_order ASC, title ASC'))
  } catch (e) { next(e) }
})

r.post('/', authenticate, requirePermission('pages.edit'), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { title, content = '', slug, seo_title = '', seo_description = '', active = true, sort_order = 0 } = req.body || {}
    if (!title || !String(title).trim()) { res.status(400).json({ error: 'Заголовок обязателен', code: 'title_required' }); return }
    const s = await uniqueSlug('pages', slug || title)
    checkReserved(s)
    const cleanContent = sanitize(content)
    const id = 'pg_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)
    await db.queryExec(
      'INSERT INTO pages (id,slug,title,content,seo_title,seo_description,active,sort_order) VALUES (?,?,?,?,?,?,?,?)',
      [id, s, title, cleanContent, seo_title, seo_description, active ? 1 : 0, Number(sort_order) || 0]
    )
    await logAction(req.user, 'Создание страницы', title, req.ip)
    res.json({ id, slug: s })
  } catch (e) { next(e) }
})

r.put('/:id', authenticate, requirePermission('pages.edit'), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { title, content, slug, seo_title, seo_description, active, sort_order } = req.body || {}
    const rows = await db.queryRows<Page>('SELECT * FROM pages WHERE id=?', [req.params.id])
    if (!rows.length) { res.status(404).json({ error: 'Не найдена', code: 'not_found' }); return }
    const p = rows[0]
    let newSlug = p.slug
    if (slug && slug !== p.slug) {
      const u = await uniqueSlug('pages', slug, p.id)
      checkReserved(u)
      newSlug = u
    }
    const cleanContent = content === undefined ? p.content : sanitize(content)
    await db.queryExec(
      'UPDATE pages SET title=?, content=?, slug=?, seo_title=?, seo_description=?, active=?, sort_order=? WHERE id=?',
      [title ?? p.title, cleanContent, newSlug, seo_title ?? p.seo_title,
       seo_description ?? p.seo_description,
       active === undefined ? p.active : (active ? 1 : 0),
       sort_order ?? p.sort_order, p.id]
    )
    await logAction(req.user, 'Редактирование страницы', title || p.title, req.ip)
    res.json({ ok: true })
  } catch (e) { next(e) }
})

r.delete('/:id', authenticate, requirePermission('pages.edit'), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rows = await db.queryRows<{ id: string; title: string }>(
      'SELECT id, title FROM pages WHERE id=?', [req.params.id]
    )
    if (!rows.length) { res.status(404).json({ error: 'Не найдена', code: 'not_found' }); return }
    await db.queryExec('DELETE FROM pages WHERE id=?', [req.params.id])
    await logAction(req.user, 'Удаление страницы', rows[0].title || '#' + req.params.id, req.ip)
    res.json({ ok: true })
  } catch (e) { next(e) }
})

export default r
