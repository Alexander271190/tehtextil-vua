import { Router, type Request, type Response } from 'express'
import * as db from '../db'
import { authenticate, requirePermission } from '../middleware/auth'
import { getAllPermissions, invalidateRoleCache, PERMISSIONS } from '../middleware/rbac'
import { logAction } from '../utils/audit'
import type { Role } from '../types'

const r = Router()
r.use(authenticate)

r.get('/permissions', requirePermission('users.manage'), async (_req: Request, res: Response): Promise<void> => {
  res.json(await getAllPermissions())
})

r.get('/', requirePermission('users.manage'), async (_req: Request, res: Response): Promise<void> => {
  const roles = await db.queryRows<Role>('SELECT * FROM roles ORDER BY sort_order ASC, id ASC')
  const rp = await db.queryRows<{ role_id: number; permission_key: string; allowed: number }>(
    'SELECT * FROM role_permissions'
  )
  const byRole: Record<number, string[]> = {}
  for (const row of rp) {
    if (row.allowed) (byRole[row.role_id] = byRole[row.role_id] || []).push(row.permission_key)
  }
  res.json(roles.map(role => ({
    ...role,
    is_system: !!role.is_system,
    permissions: byRole[role.id] || [],
  })))
})

r.post('/', requirePermission('users.manage'), async (req: Request, res: Response): Promise<void> => {
  const { slug, name } = req.body || {}
  if (!slug || !name) { res.status(400).json({ error: 'slug и name обязательны', code: 'slug_name_required' }); return }
  const exists = await db.queryRows<{ '1': number }>('SELECT 1 FROM roles WHERE slug=?', [slug])
  if (exists.length) { res.status(409).json({ error: 'Роль уже существует', code: 'duplicate_role' }); return }
  const ins = await db.queryExec('INSERT INTO roles (slug,name,is_system) VALUES (?,?,0)', [slug, name])
  await logAction(req.user, 'Создание роли', slug, req.ip)
  res.json({ id: ins.insertId })
})

r.put('/:id', requirePermission('users.manage'), async (req: Request, res: Response): Promise<void> => {
  const { name, sort_order } = req.body || {}
  const rows = await db.queryRows<Role>('SELECT * FROM roles WHERE id=?', [req.params.id])
  if (!rows.length) { res.status(404).json({ error: 'Не найдена', code: 'not_found' }); return }
  await db.queryExec(
    'UPDATE roles SET name=?, sort_order=? WHERE id=?',
    [name || rows[0].name, sort_order ?? rows[0].sort_order, req.params.id]
  )
  await logAction(req.user, 'Изменение роли', rows[0].slug, req.ip)
  res.json({ ok: true })
})

r.delete('/:id', requirePermission('users.manage'), async (req: Request, res: Response): Promise<void> => {
  const rows = await db.queryRows<Role>('SELECT * FROM roles WHERE id=?', [req.params.id])
  if (!rows.length) { res.status(404).json({ error: 'Не найдена', code: 'not_found' }); return }
  if (rows[0].is_system) { res.status(400).json({ error: 'Системную роль удалить нельзя', code: 'system_role' }); return }
  const [used] = await db.queryRows<{ c: number }>('SELECT COUNT(*) c FROM users WHERE role_id=?', [req.params.id])
  if (Number(used.c) > 0) { res.status(409).json({ error: 'Роль используется пользователями', code: 'role_in_use' }); return }
  await db.queryExec('DELETE FROM roles WHERE id=?', [req.params.id])
  await logAction(req.user, 'Удаление роли', rows[0].slug, req.ip)
  res.json({ ok: true })
})

r.put('/:id/permissions', requirePermission('users.manage'), async (req: Request, res: Response): Promise<void> => {
  const validKeys = new Set(PERMISSIONS.map(p => p.key as string))
  const keys: string[] = (Array.isArray(req.body?.permissions) ? req.body.permissions : [])
    .filter((k: any) => validKeys.has(k))
  const rows = await db.queryRows<Role>('SELECT * FROM roles WHERE id=?', [req.params.id])
  if (!rows.length) { res.status(404).json({ error: 'Не найдена', code: 'not_found' }); return }
  if (rows[0].slug === 'superadmin') {
   res.status(400).json({ error: 'У суперадмина всегда все права', code: 'superadmin_immutable' }); return
  }
  await db.queryExec('DELETE FROM role_permissions WHERE role_id=?', [req.params.id])
  for (const k of keys) {
    await db.queryExec(
      'INSERT INTO role_permissions (role_id,permission_key,allowed) VALUES (?,?,1)',
      [req.params.id, k]
    )
  }
  invalidateRoleCache(Number(req.params.id))
  await logAction(req.user, 'Права роли', `${rows[0].slug}: ${keys.length}`, req.ip)
  res.json({ ok: true })
})

export default r
