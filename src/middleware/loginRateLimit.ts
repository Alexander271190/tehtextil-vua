import type { Request, Response, NextFunction } from 'express'
import * as db from '../db'

const CACHE_TTL = 60 * 1000
const cache = { value: 10, loaded: 0 }

async function getConfiguredMax(): Promise<number> {
  if (Date.now() - cache.loaded < CACHE_TTL) return cache.value
  try {
    const rows = await db.queryRows<{ setting_value: string }>(
      "SELECT setting_value FROM settings WHERE setting_key='tech'"
    )
    if (rows.length) {
      const tech = JSON.parse(rows[0].setting_value || '{}')
      const n = Number(tech.rateLimitLoginAttempts)
      if (Number.isFinite(n) && n >= 1 && n <= 10000) cache.value = Math.floor(n)
    }
  } catch { /* fallback to last known value */ }
  cache.loaded = Date.now()
  return cache.value
}

const WINDOW_MS = 15 * 60 * 1000
const attempts = new Map<string, { count: number; resetAt: number }>()

setInterval(() => {
  const now = Date.now()
  for (const [ip, rec] of attempts) {
    if (rec.resetAt <= now) attempts.delete(ip)
  }
}, 10 * 60 * 1000).unref()

export async function loginRateLimit(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const max = await getConfiguredMax()
    const key = req.ip || 'unknown'
    const now = Date.now()
    let rec = attempts.get(key)
    if (!rec || rec.resetAt <= now) {
      rec = { count: 0, resetAt: now + WINDOW_MS }
      attempts.set(key, rec)
    }
    if (rec.count > max) {
      const retrySec = Math.ceil((rec.resetAt - now) / 1000)
      res.setHeader('Retry-After', retrySec)
      res.status(429).json({
        error: `Слишком много попыток входа. Повторите через ${Math.ceil(WINDOW_MS / 60000)} минут.`,
        code: 'rate_limit_login',
      })
      return
    }
    res.on('finish', () => {
      if (res.statusCode >= 400) rec!.count++
    })
    next()
  } catch {
    next()
  }
}
