import { http } from './client'
import type { User } from '@/types/models'

export const usersApi = {
  list: () => http.get<User[]>('/users'),
  create: (data: any) => http.post<{ id: number }>('/users', data),
  update: (id: number, data: any) => http.put<{ ok: boolean }>(`/users/${id}`, data),
  delete: (id: number) => http.delete<{ ok: boolean }>(`/users/${id}`),
  forceLogout: (id: number) => http.post<{ ok: boolean }>(`/users/${id}/force-logout`),
  resetPassword: (id: number) => http.post<{ tempPassword: string }>(`/users/${id}/reset-password`, {}),
  audit: (id: number, limit = 50) => http.get<any[]>(`/users/${id}/audit?limit=${limit}`),
}
