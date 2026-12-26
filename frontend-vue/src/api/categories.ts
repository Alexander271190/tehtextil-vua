import { http } from './client'
import type { Category } from '@/types/models'

export const categoriesApi = {
  list: () => http.get<Category[]>('/categories'),
  create: (data: Partial<Category>) => http.post<{ id: string; slug: string }>('/categories', data),
  update: (id: string, data: Partial<Category>) => http.put<{ ok: boolean; slug: string }>(`/categories/${id}`, data),
  delete: (id: string) => http.delete<{ ok: boolean }>(`/categories/${id}`),
  reorder: (ids: string[]) => http.post<{ ok: boolean }>('/categories/reorder', { ids }),
  setEnabled: (id: string, enabled: boolean) => http.put<{ enabled: boolean }>(`/categories/${id}/enabled`, { enabled }),
}
