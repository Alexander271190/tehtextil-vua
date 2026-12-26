import { http } from './client'
import type { Slide } from '@/types/models'

export const slidesApi = {
  list: () => http.get<Slide[]>('/slides'),
  create: (data: Partial<Slide>) => http.post<{ id: string }>('/slides', data),
  update: (id: string, data: Partial<Slide>) => http.put<{ ok: boolean }>(`/slides/${id}`, data),
  delete: (id: string) => http.delete<{ ok: boolean }>(`/slides/${id}`),
  reorder: (ids: string[]) => http.post<{ ok: boolean }>('/slides/reorder', { ids }),
}
