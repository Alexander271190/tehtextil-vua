// ============================================
// Pinia-store авторизации
// Замена глобального state.user / state.permissions из 04-state.js
// ============================================

import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { http, getToken, setToken } from '@/api/client'
import type { LoginResponse, User } from '@/types/models'

export const useAuthStore = defineStore('auth', () => {
  // --- State ---
  const user = ref<User | null>(null)
  const permissions = ref<Set<string>>(new Set())
  const isSuperadmin = computed(() => user.value?.role === 'superadmin')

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
    if (!getToken()) return
    try {
      const r = await http.get<{ user: User; permissions: string[] | null }>('/auth/verify')
      user.value = r.user
      permissions.value = new Set(r.permissions || [])
    } catch {
      // Токен просрочен / пользователь отключён → сброс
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
  }

  /**
   * Смена пароля.
   */
  async function changePassword(oldPassword: string, newPassword: string): Promise<void> {
    await http.post('/auth/change-password', { oldPassword, newPassword })
    if (user.value) user.value.must_change_password = 0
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
  }
})
