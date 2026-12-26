import { http } from './client'
import type { Order } from '@/types/models'

export const ordersApi = {
  list: (params?: Record<string, any>) => {
    const q = params ? '?' + new URLSearchParams(params as any).toString() : ''
    return http.get<Order[]>('/orders' + q)
  },
  get: (id: number) => http.get<Order>(`/orders/${id}`),
  setStatus: (id: number, status: string) => http.patch<{ ok: boolean }>(`/orders/${id}/status`, { status }),
  setComment: (id: number, comment: string) => http.patch<{ ok: boolean }>(`/orders/${id}/comment`, { comment }),
  delete: (id: number) => http.delete<{ ok: boolean }>(`/orders/${id}`),
}
