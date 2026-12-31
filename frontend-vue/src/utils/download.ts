import { getToken, setToken } from '@/api/client'
import { buildErrorMessage } from './errorHints'

/**
 * Скачать файл через fetch + blob.
 * - Автоматически добавляет Authorization
 * - При 401 — сбрасывает токен + редирект на /admin
 * - При ошибке — buildErrorMessage → человеческое сообщение
 * - Имя файла — из Content-Disposition если defaultFilename пустой
 */
export async function downloadFile(
  url: string,
  options: RequestInit = {},
  defaultFilename = 'download'
): Promise<void> {
  const headers: Record<string, string> = {
    ...((options.headers as Record<string, string>) || {}),
  }
  const token = getToken()
  if (token) headers['Authorization'] = 'Bearer ' + token

  const response = await fetch(url, { ...options, headers })

  if (response.status === 401) {
    setToken('')
    localStorage.removeItem('admin_original_token')
    localStorage.removeItem('admin_original_user')
    if (typeof window !== 'undefined') {
      window.location.href = '/admin'
    }
    throw new Error('Сессия истекла')
  }

  if (!response.ok) {
    let body: any = {}
    try { body = await response.json() } catch { /* ignore */ }
    const built = buildErrorMessage(body, response.status)
    throw new Error(built.hint ? `${built.message} — ${built.hint}` : built.message)
  }

  // Имя файла из Content-Disposition, если defaultFilename не задан
  const disposition = response.headers.get('Content-Disposition')
  let filename = defaultFilename
  if (!filename && disposition) {
    const match = disposition.match(/filename="?([^"]+)"?/)
    if (match) filename = decodeURIComponent(match[1])
  }

  const blob = await response.blob()
  const blobUrl = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = blobUrl
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(blobUrl)
}
