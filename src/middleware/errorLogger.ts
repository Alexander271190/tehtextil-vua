import type { NextFunction, Request, Response } from 'express'
import { logError } from '../utils/error-logger'

/** Ловит 400/403/409 (кроме /auth/*) и пишет их в app_logs */
export function errorLogger(req: Request, res: Response, next: NextFunction): void {
  const origJson = res.json.bind(res)
  res.json = ((body: any) => {
    const status = res.statusCode
    if ([400, 403, 409].includes(status) && !(req.originalUrl || req.url).startsWith('/api/auth')) {
      const msg = typeof body?.error === 'string' ? body.error
        : typeof body?.message === 'string' ? body.message
        : JSON.stringify(body ?? {}).slice(0, 500)
      logError({
        level: 'warn',
        source: 'http',
        message: msg,
        userId: (req as any).user?.id ?? null,
        userName: (req as any).user?.name ?? null,
        method: req.method,
        url: (req.originalUrl || req.url || '').slice(0, 500),
        statusCode: status,
        ip: req.ip ?? null,
      }).catch(() => {})
    }
    return origJson(body)
  }) as typeof res.json
  next()
}
