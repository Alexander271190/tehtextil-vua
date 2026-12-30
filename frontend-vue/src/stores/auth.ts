// ============================================
// Pinia-store авторизации
// Замена глобального state.user / state.permissions из 04-state.js
// ============================================

import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { http, getToken, setToken } from '@/api/client'
import type { LoginResponse, User } from '@/types/models'
import { toast } from '@/composables/useToast'

export const useAuthStore = defineStore('auth', () => {
  // --- State ---
  const user = ref<User | null>(null)
  const permissions = ref<Set<string>>(new Set())
  const isSuperadmin = computed(() => user.value?.role === 'superadmin')
  const originalToken = ref<string | null>(null)
  const originalUser = ref<User | null>(null)
  const isImpersonating = computed(() => !!originalToken.value)

  // --- Getters ---
  const isAuthenticated = computed(() => !!user.value)
  const isPasswordChangeRequired = computed(() => user.value?.must_change_password === 1)

  /**
   * Проверка права: superadmin имеет все права.
   */
  function can(perm: string): boolean {
    if (!user.value) return false
    if (user.value.role === 'superadmin') return true
    return permissions.value.has(perm)
  }

  // --- Actions ---

  /**
   * Восстановление сессии из localStorage при старте приложения.
   * Токен уже в localStorage (client.ts читает его при импорте),
   * здесь проверяем его через /auth/verify.
   */
async function init(): Promise<void> {
  const savedOrig = localStorage.getItem('admin_original_token')
  if (savedOrig) {
    originalToken.value = savedOrig
    originalUser.value = JSON.parse(localStorage.getItem('admin_original_user') || 'null')
  }
  if (!getToken()) return

  const oldPerms = permissions.value
  const oldRole = user.value?.role

  try {
    const r = await http.get<{ user: User; permissions: string[] | null }>('/auth/verify')
    user.value = r.user
    permissions.value = new Set(r.permissions || [])

    // Если это не первичная инициализация (была старая роль/права) — сравнить
    if (oldRole && oldRole !== r.user.role) {
      toast.info('Ваша роль обновлена: ' + r.user.role)
    } else if (oldRole && oldPerms.size > 0) {
      const newSet = new Set(r.permissions || [])
      const same =
        newSet.size === oldPerms.size &&
        [...newSet].every(p => oldPerms.has(p))
      if (!same) toast.info('Ваши права обновлены')
    }
  } catch {
    setToken('')
    user.value = null
    permissions.value = new Set()
  }
}
  /**
   * Вход по логину и паролю.
   */
  async function login(login: string, password: string): Promise<void> {
    const r = await http.post<LoginResponse>('/auth/login', { login, password })
    setToken(r.token)
    user.value = {
      id: r.user.id,
      login: r.user.login,
      name: r.user.name,
      role: r.user.role,
      role_id: null,
      active: 1,
      must_change_password: r.user.must_change_password ?? 0,
    }
    permissions.value = new Set(r.permissions || [])
  }

  /**
   * Выход — сброс токена и состояния.
   */
  function logout(): void {
    setToken('')
    user.value = null
    permissions.value = new Set()
    originalToken.value = null
    originalUser.value = null
    localStorage.removeItem('admin_original_token')
    localStorage.removeItem('admin_original_user')
  }
    /**
   * Смена пароля. Бэкенд ротирует токен — сохраняем новый.
   */
  async function changePassword(oldPassword: string, newPassword: string): Promise<void> {
    const r = await http.post<{ token: string; user?: User }>('/auth/change-password', {
      oldPassword,
      newPassword,
    })
    if (r?.token) setToken(r.token)
    if (r?.user) user.value = r.user
    else if (user.value) user.value.must_change_password = 0
  }


    /**
   * Вход от имени другого пользователя (имперсонация).
   */
  async function impersonate(userId: number): Promise<void> {
    if (isImpersonating.value) return
    const r = await http.post<{ token: string; user: User }>(`/auth/impersonate/${userId}`, {})
    originalToken.value = getToken()
    originalUser.value = user.value
    localStorage.setItem('admin_original_token', originalToken.value || '')
    localStorage.setItem('admin_original_user', JSON.stringify(originalUser.value))
    setToken(r.token)
    user.value = r.user
    permissions.value = new Set() // permissions целевого юзера подтянутся на первом запросе
  }

  /**
   * Возврат к своему аккаунту.
   */
  async function stopImpersonate(): Promise<void> {
    if (!originalToken.value) return
    try {
      const r = await http.post<{ token: string; user: User }>('/auth/stop-impersonate', {})
      setToken(r.token)
      user.value = r.user
      localStorage.setItem('admin_original_token', '')
      localStorage.removeItem('admin_original_token')
      localStorage.removeItem('admin_original_user')
    } finally {
      originalToken.value = null
      originalUser.value = null
    }
  }


  return {
    // state
    user,
    permissions,
    // getters
    isAuthenticated,
    isSuperadmin,
    isPasswordChangeRequired,
    can,
    // actions
    init,
    login,
    logout,
    changePassword,
    // impersonation
    originalToken,
    originalUser,
    isImpersonating,
    impersonate,
    stopImpersonate,
  }
})
