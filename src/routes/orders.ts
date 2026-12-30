import { Router, type Request, type Response } from 'express'
import rateLimit from 'express-rate-limit'
import * as db from '../db'
import { authenticate, requireRole, requirePermission } from '../middleware/auth'
import { logAction } from '../utils/audit'
import { notifyNewOrder } from '../services/notify'
import type { Order, OrderItem } from '../types'

const r = Router()

const orderLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Слишком много заявок. Повторите через 10 минут.', code: 'rate_limit_orders' },
})

/**
 * 🐛 Исправление: раньше битый JSON молча превращался в [].
 * Теперь возвращаем { items, corrupted } — админка сможет показать предупреждение.
 */
function parseItems(raw: string | OrderItem[] | null | undefined): { items: OrderItem[]; corrupted: boolean } {
  if (Array.isArray(raw)) return { items: raw, corrupted: false }
  try {
    const parsed = JSON.parse(raw || '[]')
    if (!Array.isArray(parsed)) return { items: [], corrupted: true }
    return { items: parsed, corrupted: false }
  } catch {
    return { items: [], corrupted: true }
  }
}

// POST / — публичное создание заявки
r.post('/', orderLimiter, async (req: Request, res: Response): Promise<void> => {
  const { company = '', contact, phone = '', email = '', delivery = '', items } = req.body || {}
  if (!contact || !String(contact).trim()) {
    res.status(400).json({ error: 'Контакт обязателен', code: 'contact_required' }); return
  }
  if (!Array.isArray(items) || !items.length) {
    res.status(400).json({ error: 'Корзина пуста', code: 'empty_cart' }); return
  }

  // Проверка: онлайн-заявки не отключены
  const tRow = await db.queryRows<{ setting_value: string }>(
    'SELECT setting_value FROM settings WHERE setting_key=?', ['tech']
  )
  let ordersEnabled = true
  try { ordersEnabled = JSON.parse(tRow[0]?.setting_value || '{}').ordersEnabled !== false } catch {}
  if (!ordersEnabled) {
    res.status(403).json({ error: 'Приём онлайн-заявок отключён. Позвоните нам.', code: 'orders_disabled' }); return
  }

  // Пересчёт по БД
  const ids: string[] = items.map((i: any) => i.id).filter(Boolean)
  const rows = ids.length
    ? await db.queryRows<{ id: string; title: string; price: number | null; unit: string }>(
        `SELECT id,title,price,unit FROM products WHERE id IN (${ids.map(() => '?').join(',')})`, ids
      )
    : []
  const byId = Object.fromEntries(rows.map(p => [p.id, p]))
  const safeItemsArr: OrderItem[] = []
  let total = 0
  for (const it of items) {
    const p = byId[it.id]
    if (!p) continue
    const qty = Math.max(1, Number(it.qty) || 1)
    const price = p.price == null ? null : Number(p.price)
    if (price !== null) total += price * qty
    safeItemsArr.push({ id: p.id, title: p.title, unit: p.unit, qty, price })
  }
  if (!safeItemsArr.length) {
    res.status(400).json({ error: 'Все позиции не найдены', code: 'items_not_found' }); return
  }

  const num = 'TT-' + Date.now().toString(36).toUpperCase()
  const ins = await db.queryExec(
    'INSERT INTO orders (order_num,company,contact,phone,email,delivery,items,total,status) VALUES (?,?,?,?,?,?,?,?,?)',
    [num, company, contact, phone, email, delivery, JSON.stringify(safeItemsArr), total, 'new']
  )
  notifyNewOrder({
    id: ins.insertId, order_num: num, company, contact, phone, email, delivery,
    items: safeItemsArr, total,
  }).catch(e => console.error('notify', (e as Error).message))

  res.json({ order_num: num })
})

// GET / — список с фильтрами
r.get('/', authenticate, requirePermission('orders.view'), async (req: Request, res: Response): Promise<void> => {
  const { status, q, from, to, page = 1, limit = 50 } = req.query
  const p = Math.max(1, Number(page))
  const lim = Math.min(200, Number(limit) || 50)
  const conds: string[] = []
  const params: any[] = []
  if (status) { conds.push('status=?'); params.push(status) }
  if (q) {
    conds.push('(order_num LIKE ? OR contact LIKE ? OR company LIKE ?)')
    params.push(`%${q}%`, `%${q}%`, `%${q}%`)
  }
  if (from) { conds.push('created_at >= ?'); params.push(from) }
  if (to) { conds.push('created_at <= ?'); params.push(to) }
  const where = conds.length ? 'WHERE ' + conds.join(' AND ') : ''
  const rows = await db.queryRows<Order>(
    `SELECT * FROM orders ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    [...params, lim, (p - 1) * lim]
  )
  res.json(rows.map(row => {
    const { items, corrupted } = parseItems(row.items)
    return { ...row, items, items_corrupted: corrupted }
  }))
})

// CSV-экспорт (важно: ДО /:id)
r.get('/export.csv', authenticate, requirePermission('orders.export'), async (_req: Request, res: Response): Promise<void> => {
  const rows = await db.queryRows<Order>('SELECT * FROM orders ORDER BY created_at DESC')
  const header = ['id','order_num','created_at','status','company','contact','phone','email','delivery','total','items']
  const lines = [header.join(';')]
  for (const row of rows) {
    lines.push(header.map(k => {
      const v = (row as any)[k]
      return `"${String(v ?? '').replace(/"/g, '""')}"`
    }).join(';'))
  }
  res.setHeader('Content-Type', 'text/csv; charset=utf-8')
  res.setHeader('Content-Disposition', 'attachment; filename="orders-export.csv"')
  res.send('\uFEFF' + lines.join('\n'))
})

// Одна заявка
r.get('/:id', authenticate, requirePermission('orders.view'), async (req: Request, res: Response): Promise<void> => {
  const rows = await db.queryRows<Order>('SELECT * FROM orders WHERE id=?', [req.params.id])
  if (!rows.length) { res.status(404).json({ error: 'Не найдена', code: 'not_found' }); return }
  const { items, corrupted } = parseItems(rows[0].items)
  res.json({ ...rows[0], items, items_corrupted: corrupted })
})

r.patch('/:id/status', authenticate, requirePermission('orders.edit'), async (req: Request, res: Response): Promise<void> => {
  const { status } = req.body || {}
  const allowed = ['new','processing','invoice','shipped','cancelled']
  if (!allowed.includes(status)) {
    res.status(400).json({ error: 'Недопустимый статус', code: 'invalid_status' }); return
  }
  const ex = await db.queryRows<{ '1': number }>('SELECT 1 FROM orders WHERE id=?', [req.params.id])
  if (!ex.length) { res.status(404).json({ error: 'Заявка не найдена', code: 'not_found' }); return }
  await db.queryExec('UPDATE orders SET status=?, manager_id=? WHERE id=?', [status, req.user!.id, req.params.id])
  await logAction(req.user, 'Статус заявки', `#${req.params.id}: ${status}`, req.ip)
  res.json({ ok: true })
})

r.patch('/:id/comment', authenticate, requirePermission('orders.edit'), async (req: Request, res: Response): Promise<void> => {
  const { comment = '' } = req.body || {}
  const ex = await db.queryRows<{ '1': number }>('SELECT 1 FROM orders WHERE id=?', [req.params.id])
  if (!ex.length) { res.status(404).json({ error: 'Заявка не найдена', code: 'not_found' }); return }
  await db.queryExec('UPDATE orders SET admin_comment=?, manager_id=? WHERE id=?', [comment, req.user!.id, req.params.id])
  await logAction(req.user, 'Комментарий к заявке', `#${req.params.id}`, req.ip)
  res.json({ ok: true })
})

r.delete('/:id', authenticate, requireRole(['superadmin']), async (req: Request, res: Response): Promise<void> => {
  const rows = await db.queryRows<{ '1': number }>('SELECT 1 FROM orders WHERE id=?', [req.params.id])
  if (!rows.length) { res.status(404).json({ error: 'Заявка не найдена', code: 'not_found' }); return }
  await db.queryExec('DELETE FROM orders WHERE id=?', [req.params.id])
  await logAction(req.user, 'Удаление заявки', '#' + req.params.id, req.ip)
  res.json({ ok: true })
})

export default r
