import * as db from '../db'
import type { Settings } from '../types'

let cache: { v: Settings | null; ts: number } = { v: null, ts: 0 }

export async function getAllSettings(): Promise<Settings> {
  if (cache.v && Date.now() - cache.ts < 60_000) return cache.v
  const rows = await db.queryRows<{ setting_key: string; setting_value: string }>(
    'SELECT setting_key, setting_value FROM settings'
  )
  const out: Settings = {}
  for (const r of rows) {
    try { out[r.setting_key] = JSON.parse(r.setting_value) }
    catch { out[r.setting_key] = r.setting_value }
  }
  cache = { v: out, ts: Date.now() }
  return out
}

export function invalidateSettingsCache(): void {
  cache = { v: null, ts: 0 }
}
