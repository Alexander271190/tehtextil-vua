import { Router, type Request, type Response } from 'express'
import bcrypt from 'bcryptjs'
import * as db from '../db'
import { authenticate, requirePermission } from '../middleware/auth'
import { logAction } from '../utils/audit'
import { validatePassword, getPasswordPolicy } from '../middleware/passwordPolicy'
import type { User, Role } from '../types'
import crypto from 'crypto'

const r = Router()
// Временный пароль: 12 символов, гарантированно есть все классы.
// Неоднозначные символы (l, 1, O, 0, I) исключены — их сложно продиктовать.
function generateTempPassword(len = 12): string {
  const lower = 'abcdefghijkmnpqrstuvwxyz'
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ'
  const digits = '23456789'
  const special = '!@#$%&*?'
  const all = lower + upper + digits + special
  const pick = (set: string): string => set[crypto.randomInt(set.length)]
  const chars = [pick(lower), pick(upper), pick(digits), pick(special)]
  while (chars.length < len) chars.push(pick(all))
  for (let i = chars.length - 1; i > 0; i--) {
    const j = crypto.randomInt(i + 1)
    ;[chars[i], chars[j]] = [chars[j], chars[i]]
  }
  return chars.join('')
}

r.use(authenticate, requirePermission('users.manage'))

r.get('/', async (_req: Request, res: Response): Promise<void> => {
  const rows = await db.queryRows(`
    SELECT u.id, u.login, u.name, u.role, u.role_id, r.slug AS role_slug,
           u.email, u.active, u.last_login, u.last_ip, u.created_at, u.must_change_password
    FROM users u LEFT JOIN roles r ON r.id = u.role_id
    ORDER BY u.id ASC
  `)
  res.json(rows)
})

r.post('/', async (req: Request, res: Response): Promise<void> => {
  const { login, name, password, role, role_id, email, active } = req.body || {}
  if (!login || !String(login).trim() || !name || !String(name).trim()) {
     res.status(400).json({ error: 'Логин и имя обязательны', code: 'login_name_required' }); return
  }

  // Пароль задан — обычная валидация. Пустой — генерируем временный и требуем смены.
  let finalPassword = password ? String(password) : ''
  let mustChange = 0
  if (finalPassword) {
    const policyCheck = await validatePassword(finalPassword)
    if (!policyCheck.ok) {
      res.status(400).json({ error: 'Пароль не соответствует требованиям', code: 'password_policy', errors: policyCheck.errors }); return
    }
  } else {
    const policy = await getPasswordPolicy()
    const len = Math.min(Math.max(12, policy.minLength), policy.maxLength)
    finalPassword = generateTempPassword(len)
    mustChange = 1
  }

  let roleRow: Role | null = null
  if (role_id) {
    const rr = await db.queryRows<Role>('SELECT * FROM roles WHERE id=?', [role_id])
    if (!rr.length) { res.status(400).json({ error: 'Роль не найдена', code: 'role_not_found' }); return }
    roleRow = rr[0]
  } else if (role) {
    const rr = await db.queryRows<Role>('SELECT * FROM roles WHERE slug=?', [role])
    if (!rr.length) { res.status(400).json({ error: 'Роль не найдена', code: 'role_not_found' }); return }
    roleRow = rr[0]
  } else {
    const rr = await db.queryRows<Role>("SELECT * FROM roles WHERE slug='admin'")
    if (!rr.length) { res.status(400).json({ error: 'Роль admin не найдена — сначала запустите seed', code: 'role_not_found' }); return }
    roleRow = rr[0]
  }

  const loginN = String(login).toLowerCase().trim()
  const exists = await db.queryRows<{ id: number }>('SELECT id FROM users WHERE login=?', [loginN])
  if (exists.length) { res.status(409).json({ error: 'Пользователь уже существует', code: 'duplicate_login' }); return }

  const h = await bcrypt.hash(finalPassword, 10)
  const ins = await db.queryExec(
    'INSERT INTO users (login,password_hash,name,role,role_id,email,active,must_change_password,password_changed_at) VALUES (?,?,?,?,?,?,?,?,NOW())',
    [loginN, h, String(name).trim(), roleRow.slug, roleRow.id,
     email ? String(email).trim() : null, active ? 1 : 0, mustChange]
  )
  await logAction(req.user, mustChange
    ? 'Создание пользователя (временный пароль)'
    : 'Создание пользователя', loginN, req.ip)
  res.json(mustChange ? { id: ins.insertId, tempPassword: finalPassword } : { id: ins.insertId })
})

r.put('/:id', async (req: Request, res: Response): Promise<void> => {
  const { name, password, role, role_id, email, active } = req.body || {}
  const rows = await db.queryRows<User>('SELECT * FROM users WHERE id=?', [req.params.id])
  if (!rows.length) { res.status(404).json({ error: 'Не найден', code: 'not_found' }); return }
  const u = rows[0]

  if (u.id === req.user!.id && active === false) {
    res.status(400).json({ error: 'Нельзя отключить себя', code: 'cannot_disable_self'}); return
  }

  let newRoleRow: Role | null = null
  if (role_id !== undefined && role_id !== null) {
    const rr = await db.queryRows<Role>('SELECT * FROM roles WHERE id=?', [role_id])
    if (!rr.length) { res.status(400).json({ error: 'Роль не найдена', code: 'role_not_found' }); return }
    newRoleRow = rr[0]
  } else if (role) {
    const rr = await db.queryRows<Role>('SELECT * FROM roles WHERE slug=?', [role])
    if (!rr.length) { res.status(400).json({ error: 'Роль не найдена', code: 'role_not_found' }); return }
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
      res.status(400).json({ error: 'Нельзя отключить последнего суперадмина', code: 'last_superadmin' }); return
    }
  }

  let ph: string | null = null
  if (password) {
    const policyCheck = await validatePassword(String(password))
    if (!policyCheck.ok) {
      res.status(400).json({ error: 'Пароль не соответствует требованиям', code: 'password_policy', errors: policyCheck.errors }); return
    }
   ph = await bcrypt.hash(String(password), 10)
  }

  const finalRoleSlug = newRoleRow ? newRoleRow.slug : u.role
  const finalRoleId = newRoleRow ? newRoleRow.id : u.role_id
  const finalEmail = email !== undefined ? (email ? String(email).trim() : null) : u.email

  await db.queryExec(
    `UPDATE users SET name=?, role=?, role_id=?, email=?, active=?,
       password_hash=COALESCE(?, password_hash),
       password_changed_at=IF(? IS NULL, password_changed_at, NOW()),
       must_change_password=? WHERE id=?`,
    [name || u.name, finalRoleSlug, finalRoleId, finalEmail,
     willBeActive ? 1 : 0, ph, ph,
     ph !== null ? 0 : (u.must_change_password || 0), u.id]
  )
  await logAction(req.user, 'Изменение пользователя', u.login, req.ip)
  res.json({ ok: true })
})

r.delete('/:id', async (req: Request, res: Response): Promise<void> => {
  const rows = await db.queryRows<User>('SELECT * FROM users WHERE id=?', [req.params.id])
  if (!rows.length) { res.status(404).json({ error: 'Не найден', code: 'not_found' }); return }
  const u = rows[0]
  if (u.id === req.user!.id) { res.status(400).json({ error: 'Нельзя удалить себя', code: 'cannot_delete_self' }); return }
  if (u.role === 'superadmin') {
    const [c] = await db.queryRows<{ c: number }>("SELECT COUNT(*) c FROM users WHERE role='superadmin'")
    if (Number(c.c) <= 1) { res.status(400).json({ error: 'Нельзя удалить последнего суперадмина', code: 'last_superadmin' }); return }
  }
  await db.queryExec('DELETE FROM users WHERE id=?', [u.id])
  await logAction(req.user, 'Удаление пользователя', u.login, req.ip)
  res.json({ ok: true })
})

r.post('/:id/force-logout', async (req: Request, res: Response): Promise<void> => {
  const rows = await db.queryRows<User>('SELECT * FROM users WHERE id=?', [req.params.id])
  if (!rows.length) { res.status(404).json({ error: 'Не найден', code: 'not_found' }); return }
  await db.queryExec('UPDATE users SET token_version = token_version + 1 WHERE id=?', [req.params.id])
  await logAction(req.user, 'Принудительный выход', rows[0].login, req.ip)
  res.json({ ok: true })
})

r.post('/:id/reset-password', async (req: Request, res: Response): Promise<void> => {
  const rows = await db.queryRows<User>('SELECT * FROM users WHERE id=?', [req.params.id])
  if (!rows.length) { res.status(404).json({ error: 'Не найден', code: 'not_found' }); return }
  const u = rows[0]

  if (u.id === req.user!.id) {
   res.status(400).json({ error: 'Свой пароль меняйте через «Сменить пароль»', code: 'cannot_reset_self' }); return
  }

  const policy = await getPasswordPolicy()
  const len = Math.min(Math.max(12, policy.minLength), policy.maxLength)
  const temp = generateTempPassword(len)
  const h = await bcrypt.hash(temp, 10)
  await db.queryExec(
    'UPDATE users SET password_hash=?, password_changed_at=NOW(), must_change_password=1 WHERE id=?',
    [h, u.id]
  )
  await db.queryExec('UPDATE users SET token_version = token_version + 1 WHERE id=?', [u.id])
  await logAction(req.user, 'Сброс пароля (временный)', u.login, req.ip)
  res.json({ tempPassword: temp })
})

r.get('/:id/audit', async (req: Request, res: Response): Promise<void> => {
  const lim = Math.min(200, Number(req.query.limit) || 50)
  res.json(await db.queryRows(
    'SELECT * FROM audit_log WHERE user_id=? ORDER BY created_at DESC LIMIT ?',
    [req.params.id, lim]
  ))
})

export default r
