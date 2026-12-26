import { http } from './client'
import type { LoginResponse } from '@/types/models'

export const authApi = {
  login: (login: string, password: string) =>
    http.post<LoginResponse>('/auth/login', { login, password }),
  verify: () => http.get<{ user: any; permissions: string[] | null }>('/auth/verify'),
  changePassword: (oldPassword: string, newPassword: string) =>
    http.post<{ ok: boolean }>('/auth/change-password', { oldPassword, newPassword }),
}
