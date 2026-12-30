// ============================================
// HTTP-клиент для работы с /api/*
// Перенос из frontend/js/03-api.js + типизация
// ============================================
import { buildErrorMessage } from '@/utils/errorHints'
const BASE = '/api'
const TOKEN_KEY = 'tt_token'

let token: string = localStorage.getItem(TOKEN_KEY) || ''

// Колбэки для реакции на события:
//   onUnauthorized — вызывается при 401 на защищённом эндпоинте
let onUnauthorized: (() => void) | null = null

export function setOnUnauthorized(cb: () => void): void {
  onUnauthorized = cb
}

// onPasswordChangeRequired — вызывается при 403 password_change_required
let onPasswordChangeRequired: (() => void) | null = null

export function setOnPasswordChangeRequired(cb: () => void): void {
  onPasswordChangeRequired = cb
}

export function getToken(): string {
  return token
}

export function setToken(t: string): void {
  token = t
  if (t) localStorage.setItem(TOKEN_KEY, t)
  else localStorage.removeItem(TOKEN_KEY)
}

export interface ApiError extends Error {
  status?: number
  code?: string
  errors?: string[]
}


/**
 * Базовый запрос к API.
 * - Автоматически добавляет Bearer-токен (если есть)
 * - Парсит JSON, обрабатывает ошибки
 * - На 401 для защищённых эндпоинтов (кроме /auth/login) вызывает onUnauthorized
 */
export async function request<T = any>(
  path: string,
  method: string = 'GET',
  body?: unknown,
  isForm: boolean = false
): Promise<T> {
  const headers: Record<string, string> = {}
  if (token) headers.Authorization = 'Bearer ' + token

  const init: RequestInit = { method, headers }
  if (body) {
    if (isForm) {
      init.body = body as FormData
    } else {
      headers['Content-Type'] = 'application/json'
      init.body = JSON.stringify(body)
    }
  }

  let res: Response
  try {
    res = await fetch(BASE + path, init)
  } catch (networkErr) {
    const e = new Error('Нет соединения с сервером') as ApiError
    e.code = 'NETWORK_ERROR'
    throw e
  }

  // Пытаемся распарсить JSON (иногда сервер отдаёт пустое тело)
  let data: any = null
  const ct = res.headers.get('content-type') || ''
  if (ct.includes('application/json')) {
    try { data = await res.json() } catch { data = null }
  } else {
    try { data = await res.text() } catch { data = null }
  }

  if (!res.ok) {
     // 403 password_change_required → уведомить стор (поднять флаг) и отдать понятную ошибку
    if (
      res.status === 403 &&
      data && typeof data === 'object' && data.code === 'password_change_required'
    ) {
      if (onPasswordChangeRequired) onPasswordChangeRequired()
      const e = new Error('Сначала смените пароль') as ApiError
      e.status = 403
      e.code = 'password_change_required'
      throw e
    }
    // 401 на защищённом эндпоинте → сброс токена, хвостов имперсонации и редирект на логин
    if (res.status === 401 && !path.startsWith('/auth/login')) {
      setToken('')
      localStorage.removeItem('admin_original_token')
      localStorage.removeItem('admin_original_user')
      if (typeof window !== 'undefined') {
        sessionStorage.setItem('session_expired', '1')
        window.location.href = '/admin'
      }
      if (onUnauthorized) onUnauthorized()
      const e = new Error('Сессия истекла') as ApiError
      e.status = 401
      e.code = 'SESSION_EXPIRED'
      throw e
    }

    const built = buildErrorMessage(data, res.status)
    const err = new Error(
      built.hint ? `${built.message} — ${built.hint}` : built.message
    ) as ApiError
    err.status = res.status
    err.code = (data && typeof data === 'object' && data.code) || undefined
    if (data && typeof data === 'object' && Array.isArray(data.errors)) {
      err.errors = data.errors
    }
    throw err
  }
    if (!path.startsWith('/auth/')) {
      maybeRefreshUser().catch(() => {})
   }
  return data as T
}

/**
 * Удобные обёртки для частых методов.
 */
export const http = {
  get: <T = any>(path: string) => request<T>(path, 'GET'),
  post: <T = any>(path: string, body?: unknown) => request<T>(path, 'POST', body),
  put: <T = any>(path: string, body?: unknown) => request<T>(path, 'PUT', body),
  patch: <T = any>(path: string, body?: unknown) => request<T>(path, 'PATCH', body),
  delete: <T = any>(path: string) => request<T>(path, 'DELETE'),
  upload: <T = any>(path: string, form: FormData) => request<T>(path, 'POST', form, true),
}

// ─── Фоновый refresh прав ────────────────────────────────────
let _lastPermsCheck = 0
let _refreshing = false

export async function maybeRefreshUser(): Promise<void> {
  if (_refreshing) return
  if (Date.now() - _lastPermsCheck < 60_000) return
  _lastPermsCheck = Date.now()
  _refreshing = true
  try {
    const { useAuthStore } = await import('@/stores/auth')
    const auth = useAuthStore()
    if (auth.isAuthenticated) await auth.init()
  } catch { /* тихо игнорируем — не критично */ }
  finally { _refreshing = false }
}
