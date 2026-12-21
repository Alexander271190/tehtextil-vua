import * as db from '../db'

export function startCleanupScheduler(): void {
  const raw = Number(process.env.AUDIT_LOG_RETENTION_DAYS || 90)
  const days = Math.max(1, Math.min(3650, Number.isFinite(raw) ? raw : 90))
  const run = async () => {
    try {
      const r = await db.queryExec(
        'DELETE FROM audit_log WHERE created_at < DATE_SUB(NOW(), INTERVAL ? DAY)',
        [days]
      )
      console.log(`[cleanup] removed ${r.affectedRows} rows`)
    } catch (e) {
      console.error('cleanup', (e as Error).message)
    }
  }
  setTimeout(run, 60_000)
  setInterval(run, 24 * 3600 * 1000)
}
