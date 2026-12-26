import { http } from './client'
import type { MediaItem } from '@/types/models'

export const mediaApi = {
  list: (limit = 60) => http.get<MediaItem[]>(`/media?limit=${limit}`),
  updateAlt: (id: string, alt: string) => http.patch<{ ok: boolean }>(`/media/${id}`, { alt }),
  delete: (id: string) => http.delete<{ ok: boolean }>(`/media/${id}`),
}
