import { http } from './client'

export interface ErrorLogRow {
  id: number
  level: string
  source: string | null
  message: string | null
  stack: string | null
  user_id: number | null
  user_name: string | null
  method: string | null
  url: string | null
  status_code: number | null
  ip: string | null
  created_at: string
}


export interface ErrorLogQuery {
  search?: string
  level?: string
  from?: string
  to?: string
  limit?: number
}

export const logApi = {
  list: (limit = 200) => http.get<any[]>(`/log?limit=${limit}`),
  clear: () => http.delete<{ ok: boolean; deleted: number }>('/log'),

  getErrors: (params: ErrorLogQuery = {}) => {
    const q = new URLSearchParams()
    if (params.level && params.level !== 'all') q.set('level', params.level)
    if (params.search) q.set('search', params.search)
    if (params.from) q.set('from', params.from)
    if (params.to) q.set('to', params.to)
    if (params.limit) q.set('limit', String(params.limit))
    const qs = q.toString()
    return http.get<{ errors: ErrorLogRow[] }>('/log/errors' + (qs ? '?' + qs : ''))
  },

  clearErrors: () => http.delete<{ ok: boolean; deleted: number }>('/log/errors'),
}
