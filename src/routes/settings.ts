import { Router, type Request, type Response } from 'express'
import * as db from '../db'
import { authenticate } from '../middleware/auth'
import { getAllSettings, invalidateSettingsCache } from '../utils/settings-cache'
import { logAction } from '../utils/audit'
import { invalidatePasswordPolicyCache } from '../middleware/passwordPolicy'

const r = Router()

const SECTION_PERM: Record<string, string> = {
  general: 'settings.general',
  seo: 'settings.seo',
  tech: 'settings.tech',
  colors: 'settings.design',
  cardSettings: 'settings.design',
  visibility: 'settings.design',
  homeSections: 'settings.design',
  content: 'content.edit',
  delivery: 'delivery.edit',
  slider: 'slider.edit',
}

r.get('/', authenticate, async (req: Request, res: Response): Promise<void> => {
  const s = await getAllSettings()
  if (req.user!.role === 'superadmin') { res.json(s); return }
  const tech = { ...(s.tech || {}) }
  delete tech.smtp
  delete tech.telegram
  res.json({ ...s, tech })
})

r.put('/', authenticate, async (req: Request, res: Response): Promise<void> => {
  const body = req.body || {}
  const keys = Object.keys(body)
  const updated: string[] = []
  for (const k of keys) {
    const perm = SECTION_PERM[k]
    if (!perm) continue
    if (req.user!.role !== 'superadmin') {
      if (!req.permissions || !req.permissions.has(perm)) {
        res.status(403).json({ error: `Нет права на раздел ${k}` }); return
      }
    }
    await db.queryExec(
      'INSERT INTO settings (setting_key,setting_value) VALUES (?,?) ON DUPLICATE KEY UPDATE setting_value=VALUES(setting_value)',
      [k, JSON.stringify(body[k])]
    )
    updated.push(k)
  }
  invalidateSettingsCache()
  if (updated.includes('tech')) invalidatePasswordPolicyCache()
  await logAction(req.user, 'Изменение настроек', updated.join(', '), req.ip)

  res.json({ ok: true, updated })
})

export default r
