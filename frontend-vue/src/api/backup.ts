import { http } from './client'

export const backupApi = {
  export: () => http.get<Record<string, any>>('/backup/export'),
  import: (data: any) => http.post<{ ok: boolean; imported: string[] }>('/backup/import', data),
}
