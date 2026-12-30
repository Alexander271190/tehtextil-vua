import * as db from '../db'

export interface ErrorLogOpts {
  level?: string
  source?: string
  message?: string
  stack?: string | null
  userId?: number | null
  userName?: string | null
  method?: string | null
  url?: string | null
  statusCode?: number | null
  ip?: string | null
}

/** Пишет запись в app_logs. Никогда не бросает — логирование не должно ронять запрос. */
export async function logError(opts: ErrorLogOpts): Promise<void> {
  try {
    await db.queryExec(
      `INSERT INTO app_logs (level, source, message, stack, user_id, user_name, method, url, status_code, ip)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        opts.level ?? 'error',
        opts.source ?? null,
        opts.message ?? null,
        opts.stack ?? null,
        opts.userId ?? null,
        opts.userName ?? null,
        opts.method ?? null,
        opts.url ?? null,
        opts.statusCode ?? null,
        opts.ip ?? null,
      ]
    )
  } catch (e) {
    console.error('[error-logger] не удалось записать app_logs:', e)
  }
}
