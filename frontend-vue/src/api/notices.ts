import { http } from './client'
import type { Notice } from '@/types/models'

export const noticesApi = {
  create: (data: Partial<Notice>) => http.post<{ id: string }>('/notices', data),
  update: (id: string, data: Partial<Notice>) => http.put<{ ok: boolean }>(`/notices/${id}`, data),
  delete: (id: string) => http.delete<{ ok: boolean }>(`/notices/${id}`),
  reorder: (ids: string[]) => http.post<{ ok: boolean }>('/notices/reorder', { ids }),
}
