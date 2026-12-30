import { Router, type Request, type Response } from 'express'
import * as db from '../db'
import { authenticate, requirePermission } from '../middleware/auth'
import { logAction } from '../utils/audit'
import { withTransaction, tQueryRows, tExec } from '../utils/db-helper'
import { slugify, uniqueSlug } from '../utils/slug'
import sanitize from '../utils/sanitizeHtml'
import type { Product } from '../types'
import type { ResultSetHeader } from 'mysql2/promise'

const r = Router()

const sp = (s: unknown): string[] => {
  if (Array.isArray(s)) return s as string[]
  if (s && typeof s === 'object') return s as string[]
  try { return JSON.parse(String(s || '[]')) } catch { return [] }
}

const F = [
  'title','category_id','price','unit','roll','density','width','badge',
  'description','image','image_alt','art','in_stock','recommended','sort_order',
  'slug','sku','status','seo_title','seo_description',
] as const

function pick(b: Record<string, any>): Record<string, any> {
  const o: Record<string, any> = {}
  for (const k of F) {
    if (!(k in b)) continue
    if (b[k] === undefined) continue // 🐛 fix: undefined не пишем в SQL
    if (k === 'description') { o.description = sanitize(b.description); continue }
    o[k] = b[k]
  }
  if (Array.isArray(b.specs)) o.specs = JSON.stringify(b.specs)
  else if (typeof b.specs === 'string') o.specs = JSON.stringify(b.specs.split(',').map((x: string) => x.trim()).filter(Boolean))
  if (Array.isArray(b.gallery)) o.gallery = JSON.stringify(b.gallery)
  return o
}

// Список (админка)
r.get('/', authenticate, requirePermission('products.view'), async (_req: Request, res: Response): Promise<void> => {
  const rows = await db.queryRows<Product>('SELECT * FROM products ORDER BY sort_order ASC, created_at ASC')
  res.json(rows.map(p => ({
    ...p,
    specs: sp(p.specs),
    gallery: sp(p.gallery),
    price: p.price == null ? null : Number(p.price),
    in_stock: !!p.in_stock,
    recommended: !!p.recommended,
  })))
})

// Публичная страница товара
r.get('/public/:slug', async (req: Request, res: Response): Promise<void> => {
  const rows = await db.queryRows<Product>(
    "SELECT * FROM products WHERE slug=? AND status='published'",
    [req.params.slug]
  )
  if (!rows.length) { res.status(404).json({ error: 'Не найдено', code: 'not_found' }); return }
  const p = rows[0]
  const related = await db.queryRows<Product>(
    'SELECT * FROM products WHERE category_id=? AND id<>? AND status=\'published\' LIMIT 6',
    [p.category_id, p.id]
  )
  const mapP = (x: Product) => ({
    ...x,
    specs: sp(x.specs),
    gallery: sp(x.gallery),
    price: x.price == null ? null : Number(x.price),
    in_stock: !!x.in_stock,
    recommended: !!x.recommended,
  })
  res.json({ product: mapP(p), related: related.map(mapP) })
})

// Экспорт CSV
r.get('/export', authenticate, requirePermission('products.export'), async (_req: Request, res: Response): Promise<void> => {
  const rows = await db.queryRows<Product>('SELECT * FROM products ORDER BY sort_order ASC')
  const header = ['id','slug','title','category_id','price','unit','roll','density','width','badge','in_stock','status','sku']
  const lines = [header.join(';')]
  const cell = (v: unknown) => {
    const s = String(v ?? '')
    return /^[=+\-@]/.test(s) ? `"'${s.replace(/"/g, '""')}"` : `"${s.replace(/"/g, '""')}"`
  }
  for (const p of rows) {
    lines.push(header.map(k => cell((p as any)[k])).join(';'))
  }
  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', 'attachment; filename="products-export.csv"')
  res.send('\uFEFF' + lines.join('\n'))
})

// Создание
r.post('/', authenticate, requirePermission('products.create'), async (req: Request, res: Response): Promise<void> => {
  const d = pick(req.body || {})
  if (!d.title || !String(d.title).trim()) { res.status(400).json({ error: 'Название обязательно', code: 'title_required' }); return }
  d.title = String(d.title).trim()
  d.id = 'p_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
  if (!d.art) d.art = 'whiteFold'

  if (d.slug) d.slug = await uniqueSlug('products', d.slug)
  else if (d.title) d.slug = await uniqueSlug('products', d.title)
  if (!d.sku) d.sku = (d.slug || '').toUpperCase().slice(0, 64)
  if (!d.status) d.status = 'published'

  const [m] = await db.queryRows<{ m: number }>('SELECT COALESCE(MAX(sort_order),0) m FROM products')
  d.sort_order = d.sort_order ?? (Number(m.m) + 1)

  const cols = Object.keys(d)
  try {
    await db.queryExec(
      `INSERT INTO products (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`,
      cols.map(c => d[c])
    )
  } catch (e: any) {
    if (e?.code === 'ER_DUP_ENTRY') {
      res.status(409).json({ error: 'URL уже занят', code: 'slug_conflict' }); return
    }
    throw e
  }
  await logAction(req.user, 'Создание товара', d.title, req.ip)
  res.json({ id: d.id, slug: d.slug })
})

// Сортировка
r.post('/reorder', authenticate, requirePermission('products.reorder'), async (req: Request, res: Response): Promise<void> => {
  const ids: string[] = Array.isArray(req.body?.ids) ? req.body.ids : []
  await withTransaction(async (c) => {
    for (let i = 0; i < ids.length; i++) {
      await tExec(c, 'UPDATE products SET sort_order=? WHERE id=?', [i + 1, ids[i]])
    }
  })
  await logAction(req.user, 'Порядок товаров', `${ids.length} позиций`, req.ip)
  res.json({ ok: true })
})

// Импорт
r.post('/import', authenticate, requirePermission('products.import'), async (req: Request, res: Response): Promise<void> => {
  const items: any[] = Array.isArray(req.body?.items) ? req.body.items : []
  if (!items.length) {
  res.status(400).json({ error: 'items пуст', code: 'import_empty' }); return
}

  let created = 0, updated = 0
  await withTransaction(async (c) => {
    for (const it of items) {
      if (!it.title) continue

      if (it.id) {
        const exRows = await tQueryRows<{ id: string }>(c, 'SELECT id FROM products WHERE id=?', [it.id])
        if (exRows.length) {
          await tExec(
            c,
            'UPDATE products SET title=?, category_id=?, price=?, unit=?, roll=?, density=?, width=?, in_stock=?, status=? WHERE id=?',
            [it.title, it.category_id, it.price ?? null, it.unit ?? 'рулон', it.roll, it.density, it.width,
             it.in_stock ? 1 : 0, it.status || 'draft', it.id]
          )
          updated++
          continue
        }
      }

      const id = it.id || ('p_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6))

      const root = slugify(it.slug || it.title) || 'item'
      let slug = root, n = 1
      while (true) {
        const rs = await tQueryRows<{ '1': number }>(
          c, 'SELECT 1 FROM products WHERE slug=? AND id<>?', [slug, id]
        )
        if (!rs.length) break
        slug = root + '-' + (++n)
      }

      const cols = ['id','title','category_id','price','unit','roll','density','width','badge',
        'specs','description','image','image_alt','art','in_stock','recommended',
        'slug','sku','status','seo_title','seo_description','gallery','sort_order']

      const specsVal = it.specs
        ? (typeof it.specs === 'string'
            ? JSON.stringify(it.specs.split(',').map((x: string) => x.trim()).filter(Boolean))
            : JSON.stringify(it.specs))
        : null

      const vals = [
        id, it.title, it.category_id, it.price ?? null, it.unit ?? 'рулон',
        it.roll ?? null, it.density ?? null, it.width ?? null, it.badge ?? null,
        specsVal,
        it.description ? sanitize(it.description) : null,
        it.image ?? null, it.image_alt ?? null, it.art ?? 'whiteFold',
        it.in_stock ? 1 : 0, it.recommended ? 1 : 0,
        slug, it.sku ?? slug.toUpperCase().slice(0, 64),
        it.status || 'draft', it.seo_title ?? null, it.seo_description ?? null,
        it.gallery ? JSON.stringify(it.gallery) : null,
        999 + created,
      ]

      await tExec(
        c,
        `INSERT INTO products (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`,
        vals
      )
      created++
    }
  })

  await logAction(req.user, 'Импорт товаров', `создано ${created}, обновлено ${updated}`, req.ip)
  res.json({ ok: true, created, updated })
})

// Дублирование
r.post('/:id/duplicate', authenticate, requirePermission('products.duplicate'), async (req: Request, res: Response): Promise<void> => {
  const rows = await db.queryRows<Product>('SELECT * FROM products WHERE id=?', [req.params.id])
  if (!rows.length) { res.status(404).json({ error: 'Товар не найден', code: 'not_found' }); return }
  const src = rows[0]
  const newId = 'p_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
  const slug = await uniqueSlug('products', (src.slug || src.title) + '-copy')
 
  // 🐛 FIX: JSON-колонки из БД приходят массивами.
// mysql2 query() раскрывает массивы в comma-список → count mismatch → краш.
const jsonStr = (v: unknown): string | null => {
  if (v == null) return null
  if (typeof v === 'string') return v
  return JSON.stringify(v)
}

await db.queryExec(
  `INSERT INTO products (id,title,category_id,price,unit,roll,density,width,badge,specs,description,
     image,image_alt,art,in_stock,recommended,sort_order,slug,sku,status,seo_title,seo_description,gallery)
   VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
  [newId, src.title + ' (копия)', src.category_id, src.price, src.unit, src.roll, src.density,
   src.width, src.badge, jsonStr(src.specs), src.description, src.image, src.image_alt, src.art,
   src.in_stock, 0, src.sort_order, slug, src.sku, 'draft', src.seo_title, src.seo_description, jsonStr(src.gallery)]
)
  await logAction(req.user, 'Дублирование товара', src.title, req.ip)
  res.json({ id: newId, slug })
})

// Обновление
r.put('/:id', authenticate, requirePermission('products.edit'), async (req: Request, res: Response): Promise<void> => {
  const rows = await db.queryRows<Product>('SELECT * FROM products WHERE id=?', [req.params.id])
  if (!rows.length) { res.status(404).json({ error: 'Товар не найден', code: 'not_found' }); return }
  const src = rows[0]

  const d = pick(req.body || {})
  if (d.title !== undefined && !String(d.title).trim()) {
    res.status(400).json({ error: 'Название обязательно', code: 'title_required' }); return
  }
  if (d.slug === '') delete d.slug
  if (d.title && d.title !== src.title && !d.slug) {
    d.slug = await uniqueSlug('products', d.title, req.params.id)
  }
  if (d.slug) d.slug = await uniqueSlug('products', d.slug, req.params.id)
  const cols = Object.keys(d)
  if (!cols.length) {
  res.status(400).json({ error: 'Нет полей для обновления', code: 'no_fields' });
  return
}

  try {
    await db.queryExec(
      `UPDATE products SET ${cols.map(c => c + '=?').join(', ')} WHERE id=?`,
      [...cols.map(c => d[c]), req.params.id]
    )
  } catch (e: any) {
    if (e?.code === 'ER_DUP_ENTRY') {
      res.status(409).json({ error: 'URL уже занят', code: 'slug_conflict' }); return
    }
    throw e
  }
  await logAction(req.user, 'Редактирование товара', d.title || src.title, req.ip)
  res.json({ ok: true, slug: d.slug || src.slug })
})

// Удаление
r.delete('/:id', authenticate, requirePermission('products.delete'), async (req: Request, res: Response): Promise<void> => {
  const rows = await db.queryRows<{ title: string }>('SELECT title FROM products WHERE id=?', [req.params.id])
  if (!rows.length) { res.status(404).json({ error: 'Товар не найден', code: 'not_found' }); return }
  await db.queryExec('DELETE FROM products WHERE id=?', [req.params.id])
  await logAction(req.user, 'Удаление товара', rows[0].title, req.ip)
  res.json({ ok: true })
})

// Toggle recommended
r.patch('/:id/recommended', authenticate, requirePermission('products.edit'), async (req: Request, res: Response): Promise<void> => {
  const rows = await db.queryRows<{ recommended: number; title: string }>(
    'SELECT recommended, title FROM products WHERE id=?', [req.params.id]
  )
  if (!rows.length) { res.status(404).json({ error: 'Товар не найден', code: 'not_found' }); return }
  const v = rows[0].recommended ? 0 : 1
  await db.queryExec('UPDATE products SET recommended=? WHERE id=?', [v, req.params.id])
  await logAction(req.user, 'Рекомендация', rows[0].title, req.ip)
  res.json({ recommended: !!v })
})

// Массовое изменение
r.patch('/bulk', authenticate, requirePermission('products.edit'), async (req: Request, res: Response): Promise<void> => {
  const { ids, changes } = req.body || {}
  if (!Array.isArray(ids) || !ids.length) {
  res.status(400).json({ error: 'ids обязательны', code: 'ids_required' }); return
}

  await withTransaction(async (c) => {
    for (const id of ids) {
      const sets: string[] = [], vals: any[] = []
      if (changes.category_id !== undefined) { sets.push('category_id=?'); vals.push(changes.category_id) }
      if (changes.in_stock   !== undefined) { sets.push('in_stock=?');     vals.push(changes.in_stock ? 1 : 0) }
      if (changes.status     !== undefined) { sets.push('status=?');       vals.push(changes.status) }
      if (changes.priceAdd   !== undefined) { sets.push('price = COALESCE(price,0) + ?'); vals.push(Number(changes.priceAdd)) }
      if (changes.pricePct   !== undefined) { sets.push('price = COALESCE(price,0) * (1 + ?/100)'); vals.push(Number(changes.pricePct)) }
      if (!sets.length) continue
      vals.push(id)
      await tExec(c, `UPDATE products SET ${sets.join(', ')} WHERE id=?`, vals)
    }
  })
  await logAction(req.user, 'Массовое изменение', `${ids.length} товаров`, req.ip)
  res.json({ ok: true, updated: ids.length })
})

export default r
