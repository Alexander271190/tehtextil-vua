import { Router, type Request, type Response } from 'express'
import bcrypt from 'bcryptjs'
import * as db from '../db'
import { authenticate, requirePermission } from '../middleware/auth'
import { logAction } from '../utils/audit'
import { validatePassword } from '../middleware/passwordPolicy'
import type { User, Role } from '../types'

const r = Router()
r.use(authenticate, requirePermission('users.manage'))

r.get('/', async (_req: Request, res: Response): Promise<void> => {
  const rows = await db.queryRows(`
    SELECT u.id, u.login, u.name, u.role, u.role_id, r.slug AS role_slug,
           u.email, u.active, u.last_login, u.last_ip, u.created_at
    FROM users u LEFT JOIN roles r ON r.id = u.role_id
    ORDER BY u.id ASC
  `)
  res.json(rows)
})

r.post('/', async (req: Request, res: Response): Promise<void> => {
  const { login, name, password, role, role_id, email, active } = req.body || {}
  if (!login || !String(login).trim() || !name || !String(name).trim() || !password) {
    res.status(400).json({ error: 'Логин, имя и пароль обязательны' }); return
  }
  const policyCheck = await validatePassword(String(password))
  if (!policyCheck.ok) {
    res.status(400).json({ error: 'Пароль не соответствует требованиям', errors: policyCheck.errors }); return
  }

  let roleRow: Role | null = null
  if (role_id) {
    const rr = await db.queryRows<Role>('SELECT * FROM roles WHERE id=?', [role_id])
    if (!rr.length) { res.status(400).json({ error: 'Роль не найдена' }); return }
    roleRow = rr[0]
  } else if (role) {
    const rr = await db.queryRows<Role>('SELECT * FROM roles WHERE slug=?', [role])
    if (!rr.length) { res.status(400).json({ error: 'Роль не найдена' }); return }
    roleRow = rr[0]
  } else {
    const rr = await db.queryRows<Role>("SELECT * FROM roles WHERE slug='admin'")
    if (!rr.length) { res.status(400).json({ error: 'Роль admin не найдена — сначала запустите seed' }); return }
    roleRow = rr[0]
  }

  const loginN = String(login).toLowerCase().trim()
  const exists = await db.queryRows<{ id: number }>('SELECT id FROM users WHERE login=?', [loginN])
  if (exists.length) { res.status(409).json({ error: 'Пользователь уже существует' }); return }

  const h = await bcrypt.hash(password, 10)
  const ins = await db.queryExec(
    'INSERT INTO users (login,password_hash,name,role,role_id,email,active) VALUES (?,?,?,?,?,?,?)',
    [loginN, h, String(name).trim(), roleRow.slug, roleRow.id,
     email ? String(email).trim() : null, active ? 1 : 0]
  )
  await logAction(req.user, 'Создание пользователя', loginN, req.ip)
  res.json({ id: ins.insertId })
})

r.put('/:id', async (req: Request, res: Response): Promise<void> => {
  const { name, password, role, role_id, email, active } = req.body || {}
  const rows = await db.queryRows<User>('SELECT * FROM users WHERE id=?', [req.params.id])
  if (!rows.length) { res.status(404).json({ error: 'Не найден' }); return }
  const u = rows[0]

  if (u.id === req.user!.id && active === false) {
    res.status(400).json({ error: 'Нельзя отключить себя' }); return
  }

  let newRoleRow: Role | null = null
  if (role_id !== undefined && role_id !== null) {
    const rr = await db.queryRows<Role>('SELECT * FROM roles WHERE id=?', [role_id])
    if (!rr.length) { res.status(400).json({ error: 'Роль не найдена' }); return }
    newRoleRow = rr[0]
  } else if (role) {
    const rr = await db.queryRows<Role>('SELECT * FROM roles WHERE slug=?', [role])
    if (!rr.length) { res.status(400).json({ error: 'Роль не найдена' }); return }
    newRoleRow = rr[0]
  }

  const willBeSuper = newRoleRow ? newRoleRow.slug === 'superadmin' : u.role === 'superadmin'
  const willBeActive = active === undefined ? !!u.active : !!active
  if (u.role === 'superadmin' && (!willBeSuper || !willBeActive)) {
    const [c] = await db.queryRows<{ c: number }>(
      "SELECT COUNT(*) c FROM users WHERE role='superadmin' AND active=1 AND id<>?",
      [u.id]
    )
    if (Number(c.c) === 0) {
      res.status(400).json({ error: 'Нельзя отключить последнего суперадмина' }); return
    }
  }

  let ph: string | null = null
  if (password) {
    const policyCheck = await validatePassword(String(password))
    if (!policyCheck.ok) {
      res.status(400).json({ error: 'Пароль не соответствует требованиям', errors: policyCheck.errors }); return
    }
    ph = await bcrypt.hash(password, 10)
  }

  const finalRoleSlug = newRoleRow ? newRoleRow.slug : u.role
  const finalRoleId = newRoleRow ? newRoleRow.id : u.role_id
  const finalEmail = email !== undefined ? (email ? String(email).trim() : null) : u.email

  await db.queryExec(
    `UPDATE users SET name=?, role=?, role_id=?, email=?, active=?,
       password_hash=COALESCE(?, password_hash) WHERE id=?`,
    [name || u.name, finalRoleSlug, finalRoleId, finalEmail,
     willBeActive ? 1 : 0, ph, u.id]
  )
  await logAction(req.user, 'Изменение пользователя', u.login, req.ip)
  res.json({ ok: true })
})

r.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  const rows = await db.queryRows<User>('SELECT * FROM users WHERE id=?', [req.params.id])
  if (!rows.length) { res.status(404).json({ error: 'Не найден' }); return }
  const u = rows[0]
  if (u.id === req.user!.id) { res.status(400).json({ error: 'Нельзя удалить себя' }); return }
  if (u.role === 'superadmin') {
    const [c] = await db.queryRows<{ c: number }>("SELECT COUNT(*) c FROM users WHERE role='superadmin'")
    if (Number(c.c) <= 1) { res.status(400).json({ error: 'Нельзя удалить последнего суперадмина' }); return }
  }
  await db.queryExec('DELETE FROM users WHERE id=?', [u.id])
  await logAction(req.user, 'Удаление пользователя', u.login, req.ip)
  res.json({ ok: true })
})

r.post('/:id/force-logout', async (req: Request, res: Response): Promise<void> => {
  const rows = await db.queryRows<User>('SELECT * FROM users WHERE id=?', [req.params.id])
  if (!rows.length) { res.status(404).json({ error: 'Не найден' }); return }
  await db.queryExec('UPDATE users SET token_version = token_version + 1 WHERE id=?', [req.params.id])
  await logAction(req.user, 'Принудительный выход', rows[0].login, req.ip)
  res.json({ ok: true })
})

r.get('/:id/audit', async (req: Request, res: Response): Promise<void> => {
  const lim = Math.min(200, Number(req.query.limit) || 50)
  res.json(await db.queryRows(
    'SELECT * FROM audit_log WHERE user_id=? ORDER BY created_at DESC LIMIT ?',
    [req.params.id, lim]
  ))
})

export default r
