import { http } from './client'
import type { Settings } from '@/types/models'

export const settingsApi = {
  getAll: () => http.get<Settings>('/settings'),
  update: (patch: Partial<Settings>) => http.put<{ ok: boolean; updated: string[] }>('/settings', patch),
}
