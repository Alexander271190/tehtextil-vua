import { Router, type Request, type Response } from 'express'
import bcrypt from 'bcryptjs'
import * as db from '../db'
import { authenticate, signToken } from '../middleware/auth'
import { getPermissionsForUser } from '../middleware/rbac'
import { logAction } from '../utils/audit'
import { loginRateLimit } from '../middleware/loginRateLimit'
import { validatePassword, getPasswordPolicy } from '../middleware/passwordPolicy'
import type { User } from '../types'

const r = Router()

r.post('/login', loginRateLimit, async (req: Request, res: Response): Promise<void> => {
  const { login, password } = req.body || {}
  if (!login || !password) { res.status(400).json({ error: 'Логин и пароль обязательны' }); return }
  const rows = await db.queryRows<User & { password_hash: string }>(
   'SELECT * FROM users WHERE login=? AND active=1',
    [String(login).toLowerCase().trim()]
  )
  if (!rows.length) { res.status(401).json({ error: 'Неверный логин или пароль' }); return }
  const u = rows[0]
  if (!(await bcrypt.compare(password, u.password_hash))) {
    res.status(401).json({ error: 'Неверный логин или пароль' }); return
  }

  await db.queryExec('UPDATE users SET last_login=NOW(), last_ip=? WHERE id=?', [req.ip ?? null, u.id])

  const token = signToken(u)
  await logAction({ id: u.id, login: u.login, name: u.name }, 'Вход в панель', u.login, req.ip)

  const perms = u.role === 'superadmin' ? null : [...(await getPermissionsForUser(u))]
  const needPasswordChange = !!u.must_change_password
  res.json({
    token,
    user: {
      id: u.id, login: u.login, name: u.name, role: u.role,
      must_change_password: needPasswordChange ? 1 : 0,
    },
    permissions: perms,
    needPasswordChange,
  })
})

r.get('/verify', authenticate, async (req: Request, res: Response): Promise<void> => {
  const perms = req.user!.role === 'superadmin' ? null : [...(req.permissions || [])]
  res.json({
    user: {
      id: req.user!.id,
      login: req.user!.login,
      name: req.user!.name,
      role: req.user!.role,
      must_change_password: req.user!.must_change_password || 0,
    },

    permissions: perms,
  })
})

r.post('/change-password', authenticate, async (req: Request, res: Response): Promise<void> => {
  const { oldPassword, newPassword } = req.body || {}
  if (!newPassword) {
    res.status(400).json({ error: 'Новый пароль обязателен' }); return
  }
  const policyCheck = await validatePassword(String(newPassword))
  if (!policyCheck.ok) {
    res.status(400).json({ error: 'Пароль не соответствует требованиям', errors: policyCheck.errors }); return
  }

  const rows = await db.queryRows<User & { password_hash: string }>(
    'SELECT * FROM users WHERE id=?', [req.user!.id]
  )
  if (!rows.length) { res.status(404).json({ error: 'Пользователь не найден' }); return }
  if (!(await bcrypt.compare(oldPassword || '', rows[0].password_hash))) {
    res.status(400).json({ error: 'Старый пароль неверный' }); return
  }
  const h = await bcrypt.hash(newPassword, 10)
  await db.queryExec(
    'UPDATE users SET password_hash=?, must_change_password=0 WHERE id=?',
    [h, req.user!.id]
  )

  await logAction(req.user, 'Смена пароля', req.user!.login, req.ip)
  res.json({ ok: true })
})

r.get('/password-policy', async (_req: Request, res: Response): Promise<void> => {
  res.json(await getPasswordPolicy())
})

export default r
