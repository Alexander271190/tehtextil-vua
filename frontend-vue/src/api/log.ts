import { http } from './client'

export const logApi = {
  list: (limit = 200) => http.get<any[]>(`/log?limit=${limit}`),
  clear: () => http.delete<{ ok: boolean; deleted: number }>('/log'),
}
