import jwt from 'jsonwebtoken'
import type { Request, Response, NextFunction } from 'express'
import * as db from '../db'
import { getPermissionsForUser } from './rbac'
import type { User, JwtPayload } from '../types'

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me'
const JWT_TTL = process.env.JWT_TTL || '12h'

// 🐛 Исправление: в production не допускаем дефолтный секрет
if (process.env.NODE_ENV === 'production') {
  const bad = !process.env.JWT_SECRET
    || process.env.JWT_SECRET === 'dev-secret-change-me'
    || process.env.JWT_SECRET === 'tt_jwt_secret_2026_change_me'
    || process.env.JWT_SECRET === 'replace_with_openssl_rand_hex_32'
  if (bad) {
    console.error('[FATAL] JWT_SECRET не задан или используется дефолт. Остановка.')
    process.exit(1)
  }
}

export function signToken(u: User, extra?: Partial<JwtPayload>): string {
  const payload: JwtPayload = {
    id: u.id,
    login: u.login,
    role: u.role,
    name: u.name,
    tv: u.token_version || 0,
    ...extra,
  }
  return jwt.sign(payload, JWT_SECRET, { expiresIn: JWT_TTL as any })
}


export async function authenticate(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const h = req.headers.authorization || ''
    const t = h.startsWith('Bearer ') ? h.slice(7) : null
    if (!t) return void res.status(401).json({ error: 'Требуется авторизация', code: 'unauthorized' })
    const p = jwt.verify(t, JWT_SECRET) as JwtPayload
    const rows = await db.queryRows<User>(
     'SELECT id,login,name,role,active,role_id,token_version,must_change_password,password_changed_at FROM users WHERE id=?',
     [p.id]
   )

    if (!rows.length || !rows[0].active) return void res.status(401).json({ error: 'Пользователь неактивен', code: 'user_inactive' })
    if ((rows[0].token_version || 0) !== (p.tv || 0)) {
      return void res.status(401).json({ error: 'Сессия устарела', code: 'session_expired' })
    }
    // Пароль сменён после выдачи этого токена → сессия недействительна
    if (rows[0].password_changed_at && !p.impersonatedBy) {
      const pwdTs = Math.floor(new Date(rows[0].password_changed_at).getTime() / 1000)
      if (pwdTs > (p.iat || 0) + 2) {
        return void res.status(401).json({ error: 'Пароль был изменён, войдите заново', code: 'password_changed' })
      }
    }

    // Сначала заполняем контекст запроса
    req.user = rows[0]
    req.permissions = await getPermissionsForUser(rows[0])
    req.impersonatedBy = p.impersonatedBy

    // Пользователь обязан сменить пароль — пропускаем auth-эндпоинты и имперсонацию
    if (rows[0].must_change_password && !req.impersonatedBy && !req.originalUrl.startsWith('/api/auth/')) {
      return void res.status(403).json({
        error: 'Требуется смена пароля',
        code: 'password_change_required',
      })
    }
    next()
  } catch {
    res.status(401).json({ error: 'Неверный или просроченный токен', code: 'invalid_token' })
  }
}

export function requireRole(roles: string[]) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) return void res.status(401).json({ error: 'Требуется авторизация', code: 'unauthorized' })
    if (!roles.includes(req.user.role)) return void res.status(403).json({ error: 'Недостаточно прав', code: 'forbidden'
 })
    next()
  }
}

export function requirePermission(key: string) {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) return void res.status(401).json({ error: 'Требуется авторизация', code: 'unauthorized' })
    if (req.user.role === 'superadmin') return next()
    if (!req.permissions || !req.permissions.has(key)) {
      return void res.status(403).json({ error: 'Действие отключено', code: 'forbidden' })
    }
    next()
  }
}
