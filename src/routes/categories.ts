import { Router, type Request, type Response } from 'express'
import * as db from '../db'
import { authenticate, requirePermission } from '../middleware/auth'
import { logAction } from '../utils/audit'
import { uniqueSlug } from '../utils/slug'
import { withTransaction, tExec } from '../utils/db-helper'
import type { Category } from '../types'

const r = Router()

r.get('/', authenticate, async (_req: Request, res: Response): Promise<void> => {
  res.json(await db.queryRows('SELECT * FROM categories ORDER BY sort_order ASC, name ASC'))
})

r.post('/', authenticate, requirePermission('categories.edit'), async (req: Request, res: Response): Promise<void> => {
  const body = req.body || {}
  const name = String(body.name || '').trim()
  if (!name) { res.status(400).json({ error: 'Название обязательно', code: 'name_required' }); return }

  const id = 'cat_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)
  const slug = await uniqueSlug('categories', body.slug || name)
  const [m] = await db.queryRows<{ m: number }>('SELECT COALESCE(MAX(sort_order),0) m FROM categories')

  await db.queryExec(
    `INSERT INTO categories (id,name,slug,seo_title,seo_description,description,parent_id,icon,enabled,sort_order)
     VALUES (?,?,?,?,?,?,?,?,?,?)`,
    [id, name, slug,
     body.seo_title || '',
     body.seo_description || '',
     body.description || '',
     body.parent_id || null,
     body.icon || '',
     body.enabled === false ? 0 : 1,
     Number(m.m) + 1]
  )
  await logAction(req.user, 'Создание категории', name, req.ip)
  res.json({ id, name, slug })
})

r.post('/reorder', authenticate, requirePermission('categories.edit'), async (req: Request, res: Response): Promise<void> => {
  const ids: string[] = Array.isArray(req.body?.ids) ? req.body.ids : []
  if (!ids.length) { res.status(400).json({ error: 'ids обязательны', code: 'ids_required' }); return }

  await withTransaction(async (c) => {
    for (let i = 0; i < ids.length; i++) {
      await tExec(c, 'UPDATE categories SET sort_order=? WHERE id=?', [i + 1, ids[i]])
    }
  })
  await logAction(req.user, 'Порядок категорий', `${ids.length} позиций`, req.ip)
  res.json({ ok: true })
})

r.put('/:id', authenticate, requirePermission('categories.edit'), async (req: Request, res: Response): Promise<void> => {
  const rows = await db.queryRows<Category>('SELECT * FROM categories WHERE id=?', [req.params.id])
   if (!rows.length) { res.status(404).json({ error: 'Категория не найдена', code: 'not_found' }); return }
  const cat = rows[0]
  const body = req.body || {}

  if (body.slug !== undefined && !String(body.slug).trim()) delete body.slug

  const F = ['name','slug','seo_title','seo_description','description','parent_id','icon','enabled','sort_order']
  const sets: string[] = [], vals: any[] = []
  let newSlug: string | null = null

  for (const k of F) {
    if (!(k in body)) continue
    if (k === 'name') {
      const v = String(body.name || '').trim()
      if (!v) { res.status(400).json({ error: 'Название обязательно', code: 'name_required' }); return }
      sets.push('name=?'); vals.push(v)
    } else if (k === 'slug') {
      const v = String(body.slug || '').trim()
      if (!v) continue
      newSlug = v !== cat.slug ? await uniqueSlug('categories', v, req.params.id) : cat.slug
      sets.push('slug=?'); vals.push(newSlug)
    } else if (k === 'enabled') {
      sets.push('enabled=?'); vals.push(body.enabled ? 1 : 0)
    } else if (k === 'parent_id') {
      sets.push('parent_id=?'); vals.push(body.parent_id || null)
    } else if (k === 'sort_order') {
      sets.push('sort_order=?'); vals.push(Number(body.sort_order) || 0)
    } else {
      sets.push(`${k}=?`); vals.push(body[k] ?? null)
    }
  }

  if (body.name && String(body.name).trim() !== cat.name && body.slug === undefined) {
    newSlug = await uniqueSlug('categories', body.name, req.params.id)
    sets.push('slug=?'); vals.push(newSlug)
  }

  if (!sets.length) { res.status(400).json({ error: 'Нет полей', code: 'no_fields' }); return }
  vals.push(req.params.id)
  await db.queryExec(`UPDATE categories SET ${sets.join(', ')} WHERE id=?`, vals)
  await logAction(req.user, 'Изменение категории', body.name || cat.name, req.ip)
  res.json({ ok: true, slug: newSlug || cat.slug })
})

r.put('/:id/enabled', authenticate, requirePermission('categories.edit'), async (req: Request, res: Response): Promise<void> => {
  const rows = await db.queryRows<{ name: string }>('SELECT name FROM categories WHERE id=?', [req.params.id])
  if (!rows.length) { res.status(404).json({ error: 'Категория не найдена', code: 'not_found' }); return }
  const v = req.body?.enabled ? 1 : 0
  await db.queryExec('UPDATE categories SET enabled=? WHERE id=?', [v, req.params.id])
  await logAction(req.user, 'Видимость категории', `${rows[0].name}: ${v ? 'вкл' : 'выкл'}`, req.ip)
  res.json({ enabled: !!v })
})

r.delete('/:id', authenticate, requirePermission('categories.delete'), async (req: Request, res: Response): Promise<void> => {
  const cat = await db.queryRows<{ name: string }>('SELECT name FROM categories WHERE id=?', [req.params.id])
  if (!cat.length) { res.status(404).json({ error: 'Категория не найдена', code: 'not_found' }); return }

  const [used] = await db.queryRows<{ c: number }>(
    'SELECT COUNT(*) c FROM products WHERE category_id=?', [req.params.id]
  )
 if (Number(used.c) > 0) {
  res.status(409).json({
    error: `В категории есть товары (${used.c}). Сначала перенесите или удалите их.`,
    code: 'category_has_products',
  })
  return
}

const [kids] = await db.queryRows<{ c: number }>(
  'SELECT COUNT(*) c FROM categories WHERE parent_id=?', [req.params.id]
)
if (Number(kids.c) > 0) {
  res.status(409).json({
    error: `Есть дочерние категории (${kids.c}). Сначала удалите или перенесите их.`,
    code: 'category_has_children',
  })
  return
}

  await db.queryExec('DELETE FROM categories WHERE id=?', [req.params.id])
  await logAction(req.user, 'Удаление категории', cat[0].name, req.ip)
  res.json({ ok: true })
})

export default r
