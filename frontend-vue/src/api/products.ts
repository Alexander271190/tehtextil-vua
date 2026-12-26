// ============================================
// API: товары (публичные + админские)
// ============================================

import { http } from './client'
import type { Product, ProductPublicResponse } from '@/types/models'

export const productsApi = {
  /** Список всех (админка) */
  list: () => http.get<Product[]>('/products'),

  /** Публичная страница товара по slug (с похожими) */
  getPublic: (slug: string) =>
    http.get<ProductPublicResponse>(`/products/public/${encodeURIComponent(slug)}`),

  create: (data: Partial<Product>) =>
    http.post<{ id: string; slug: string }>('/products', data),

  update: (id: string, data: Partial<Product>) =>
    http.put<{ ok: boolean; slug: string }>(`/products/${id}`, data),

  delete: (id: string) => http.delete<{ ok: boolean }>(`/products/${id}`),

  reorder: (ids: string[]) => http.post<{ ok: boolean }>('/products/reorder', { ids }),

  duplicate: (id: string) =>
    http.post<{ id: string; slug: string }>(`/products/${id}/duplicate`),

  import: (items: any[]) =>
    http.post<{ ok: boolean; created: number; updated: number }>('/products/import', { items }),

  exportCsv: () => {
    // CSV — через fetch с Authorization, чтобы скачать файл
    const token = localStorage.getItem('tt_token') || ''
    return fetch('/api/products/export', {
      headers: token ? { Authorization: 'Bearer ' + token } : {},
    })
  },

  recommended: (id: string) =>
    http.patch<{ recommended: boolean }>(`/products/${id}/recommended`),

  bulk: (ids: string[], changes: Record<string, any>) =>
    http.patch<{ ok: boolean; updated: number }>('/products/bulk', { ids, changes }),
}
