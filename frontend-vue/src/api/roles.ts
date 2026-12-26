import { http } from './client'
import type { Role, Permission } from '@/types/models'

export const rolesApi = {
  list: () => http.get<Role[]>('/roles'),
  permissions: () => http.get<Permission[]>('/roles/permissions'),
  create: (data: { slug: string; name: string }) => http.post<{ id: number }>('/roles', data),
  update: (id: number, data: { name?: string; sort_order?: number }) => http.put<{ ok: boolean }>(`/roles/${id}`, data),
  delete: (id: number) => http.delete<{ ok: boolean }>(`/roles/${id}`),
  setPermissions: (id: number, permissions: string[]) =>
    http.put<{ ok: boolean }>(`/roles/${id}/permissions`, { permissions }),
}
