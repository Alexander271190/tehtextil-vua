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

// Режим имперсонации из tech-настроек
async function getImpersonationMode(): Promise<string> {
  try {
    const rows = await db.queryRows<{ setting_value: string }>(
      'SELECT setting_value FROM settings WHERE setting_key=?',
      ['tech']
    )
    if (!rows.length) return 'admin'
    const tech = typeof rows[0].setting_value === 'string'
      ? JSON.parse(rows[0].setting_value)
      : rows[0].setting_value
    return String(tech?.impersonationMode || 'admin')
  } catch {
    return 'admin' // безопасный дефолт при сбое чтения настроек
  }
}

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
  res.status(400).json({
    error: 'Пароль не соответствует требованиям',
    code: 'password_policy',
    errors: policyCheck.errors,
  }); return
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
    'UPDATE users SET password_hash=?, password_changed_at=NOW(), must_change_password=0 WHERE id=?',
    [h, req.user!.id]
  )

  await logAction(req.user, 'Смена пароля', req.user!.login, req.ip)

  // Ротация токена: старый стал невалидным (iat < password_changed_at),
  // выдаём новый, чтобы пользователя не выкинуло из сессии
  const updated = await db.queryRows<User>('SELECT * FROM users WHERE id=?', [req.user!.id])
  const token = signToken(updated[0])
  res.json({
    ok: true,
    token,
    user: {
      id: updated[0].id,
      login: updated[0].login,
      name: updated[0].name,
      role: updated[0].role,
      must_change_password: 0,
    },
  })
})
r.get('/password-policy', async (_req: Request, res: Response): Promise<void> => {
  res.json(await getPasswordPolicy())
})

// POST /api/auth/impersonate/:userId — войти от имени другого пользователя
r.post('/impersonate/:userId', authenticate, async (req: Request, res: Response): Promise<void> => {
  const actor = req.user!
  const mode = await getImpersonationMode()
  if (mode === 'off') { res.status(403).json({ error: 'Имперсонация отключена' }); return }

  const isSuper = actor.role === 'superadmin'
  if (!isSuper && (mode === 'admin' || actor.role !== 'admin')) {
    res.status(403).json({ error: 'Недостаточно прав' }); return
  }

  const rows = await db.queryRows<User>('SELECT * FROM users WHERE id=?', [req.params.userId])
  if (!rows.length) { res.status(404).json({ error: 'Пользователь не найден' }); return }
  const target = rows[0]

  if (target.role === 'superadmin') { res.status(400).json({ error: 'Имперсонация суперадмина запрещена' }); return }
  if (!target.active) { res.status(400).json({ error: 'Пользователь отключён' }); return }

  const token = signToken(target, { impersonatedBy: actor.id, impersonatedByName: actor.name })
  await logAction(actor, 'Имперсонация', `${actor.login} → ${target.login}`, req.ip)
  res.json({
    token,
    user: { id: target.id, login: target.login, name: target.name, role: target.role, email: target.email },
  })
})

// POST /api/auth/stop-impersonate — вернуться к своему аккаунту
r.post('/stop-impersonate', authenticate, async (req: Request, res: Response): Promise<void> => {
  if (!req.impersonatedBy) { res.status(400).json({ error: 'Активной имперсонации нет' }); return }
  const rows = await db.queryRows<User>('SELECT * FROM users WHERE id=?', [req.impersonatedBy])
  if (!rows.length || !rows[0].active) {
    res.status(403).json({ error: 'Исходный аккаунт недоступен' }); return
  }
  const orig = rows[0]
  const token = signToken(orig)
  await logAction(req.user, 'Завершение имперсонации', orig.login, req.ip)
  res.json({ token, user: { id: orig.id, login: orig.login, name: orig.name, role: orig.role, email: orig.email } })
})


export default r
