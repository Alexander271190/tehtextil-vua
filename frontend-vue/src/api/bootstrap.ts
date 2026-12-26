// ============================================
// API: bootstrap — начальные данные приложения
// ============================================

import { http } from './client'
import type { BootstrapResponse } from '@/types/models'

/**
 * Публичный bootstrap — данные для витрины.
 * Возвращает: settings (без секретов), categories, products, slides, pages, notices.
 */
export function fetchPublicBootstrap(): Promise<BootstrapResponse> {
  return http.get<BootstrapResponse>('/bootstrap/public')
}

/**
 * Админский bootstrap — полные настройки + все товары (включая черновики).
 * Требует авторизации.
 */
export function fetchAdminBootstrap(): Promise<BootstrapResponse> {
  return http.get<BootstrapResponse>('/bootstrap')
}
