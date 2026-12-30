import { http } from './client'
import type { User } from '@/types/models'

export interface PasswordPolicy {
  minLength: number
  maxLength: number
  requireLower: boolean
  requireUpper: boolean
  requireDigit: boolean
  requireSpecial: boolean
  forbidSpaces: boolean
}

export interface LoginResponse {
  token: string
  user: User
}

export const authApi = {
  login: (login: string, password: string) =>
    http.post<LoginResponse>('/auth/login', { login, password }),
  verify: () => http.get<{ user: any; permissions: string[] | null }>('/auth/verify'),
  changePassword: (oldPassword: string, newPassword: string) =>
    http.post<{ ok: boolean }>('/auth/change-password', { oldPassword, newPassword }),
  getPasswordPolicy: () => http.get<PasswordPolicy>('/auth/password-policy'),
  impersonate: (userId: number) => http.post<{ token: string; user: User }>(`/auth/impersonate/${userId}`, {}),
  stopImpersonate: () => http.post<{ token: string; user: User }>('/auth/stop-impersonate', {}),
}
