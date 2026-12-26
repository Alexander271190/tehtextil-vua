import { http } from './client'

export const uploadApi = {
  upload: (file: File) => {
    const fd = new FormData()
    fd.append('file', file)
    return http.upload<{ url: string; mediaId: string; width: number; height: number; size: number }>('/upload', fd)
  },
}
