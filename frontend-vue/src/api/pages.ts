// ============================================
// API: страницы (статичные)
// ============================================

import { http } from './client'
import type { Page } from '@/types/models'

export const pagesApi = {
  list: () => http.get<Page[]>('/pages'),

  /** Публичное чтение по slug */
  getPublic: (slug: string) =>
    http.get<Page>(`/pages/public/${encodeURIComponent(slug)}`),

  create: (data: Partial<Page>) =>
    http.post<{ id: string; slug: string }>('/pages', data),

  update: (id: string, data: Partial<Page>) =>
    http.put<{ ok: boolean }>(`/pages/${id}`, data),

  delete: (id: string) =>
    http.delete<{ ok: boolean }>(`/pages/${id}`),
}
