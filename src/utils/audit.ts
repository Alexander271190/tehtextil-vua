import * as db from '../db'

export interface AuditUser {
  id?: number | null
  name?: string
  login?: string
}

export async function logAction(
  user: AuditUser | null | undefined,
  action: string,
  details: string = '',
  ip: string | null | undefined = null
): Promise<void> {
  try {
    await db.queryExec(
      'INSERT INTO audit_log (user_id,user_name,action,details,ip) VALUES (?,?,?,?,?)',
      [
        user?.id ?? null,
        user ? `${user.name} (${user.login})` : 'system',
        action,
        String(details).slice(0, 2000),
        ip ?? null,
      ]
    )
  } catch (e) {
    console.error('audit err', (e as Error).message)
  }
}
