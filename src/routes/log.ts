import { Router, type Request, type Response, type NextFunction } from 'express'
import * as db from '../db'
import { authenticate, requirePermission, requireRole } from '../middleware/auth'
import { logAction } from '../utils/audit'

const r = Router()
r.use(authenticate)

r.get('/', requirePermission('logs.view'), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { user_id, action, from, to, q, limit = 200, page = 1 } = req.query
    const lim = Math.max(1, Math.min(500, Number(limit) || 200))
    const off = (Math.max(1, Number(page) || 1) - 1) * lim
    const conds: string[] = []
    const params: any[] = []
    if (user_id) { conds.push('user_id=?'); params.push(user_id) }
    if (action) { conds.push('action LIKE ?'); params.push(`%${action}%`) }
    if (from) { conds.push('created_at >= ?'); params.push(from) }
    if (to) { conds.push('created_at <= ?'); params.push(to) }
    if (q) {
      conds.push('(action LIKE ? OR details LIKE ? OR user_name LIKE ?)')
      params.push(`%${q}%`, `%${q}%`, `%${q}%`)
    }
    const where = conds.length ? 'WHERE ' + conds.join(' AND ') : ''
    res.json(await db.queryRows(
      `SELECT * FROM audit_log ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
      [...params, lim, off]
    ))
  } catch (e) { next(e) }
})

// Очистка: сначала DELETE, потом запись в журнал (иначе она удалится вместе с остальными)
r.delete('/', requireRole(['superadmin']), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const [row] = await db.queryRows<{ c: number }>('SELECT COUNT(*) c FROM audit_log')
    await db.queryExec('DELETE FROM audit_log')
    await logAction(req.user, 'Очистка журнала аудита', `${row.c} записей удалено`, req.ip)
    res.json({ ok: true, deleted: row.c })
  } catch (e) { next(e) }
})

// GET /api/log/errors — журнал ошибок приложения
r.get('/errors', requirePermission('logs.view'), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { search, level, from, to } = req.query as Record<string, string>
    const lim = Math.max(1, Math.min(1000, Number(req.query.limit) || 200))

    const conds: string[] = []
    const params: any[] = []
    if (level && level !== 'all') { conds.push('level=?'); params.push(level) }
    if (search) {
      conds.push('(message LIKE ? OR user_name LIKE ? OR url LIKE ?)')
      params.push(`%${search}%`, `%${search}%`, `%${search}%`)
    }
    if (from) { conds.push('created_at >= ?'); params.push(from) }
    if (to)   { conds.push('created_at <= ?'); params.push(`${to} 23:59:59`) }
    const where = conds.length ? 'WHERE ' + conds.join(' AND ') : ''

    const rows = await db.queryRows(
      `SELECT id, level, source, message, user_id, user_name, method, url, status_code, ip, created_at
       FROM app_logs ${where}
       ORDER BY created_at DESC, id DESC
       LIMIT ?`,
      [...params, lim]
    )
    res.json({ errors: rows })
  } catch (e) { next(e) }
})

// DELETE /api/log/errors — очистка журнала ошибок (только суперадмин)
r.delete('/errors', requireRole(['superadmin']), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const [row] = await db.queryRows<{ c: number }>('SELECT COUNT(*) c FROM app_logs')
    await db.queryExec('DELETE FROM app_logs')
    await logAction(req.user, 'Очистка журнала ошибок', `${row.c} записей удалено`, req.ip)
    res.json({ ok: true, deleted: row.c })
  } catch (e) { next(e) }
})


export default r
