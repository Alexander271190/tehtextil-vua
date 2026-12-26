// ============================================
// Toast-уведомления
// Перенос из frontend/js/03-api.js (showToast) в Vue-композабл
// ============================================

import { ref } from 'vue'

export type ToastType = 'info' | 'success' | 'warning' | 'error'

export interface ToastItem {
  id: number
  message: string
  type: ToastType
  duration: number
}

// Глобальное состояние — единое для всего приложения
const toasts = ref<ToastItem[]>([])
let nextId = 1

function remove(id: number): void {
  toasts.value = toasts.value.filter(t => t.id !== id)
}

function push(message: string, type: ToastType = 'info', duration: number = 3500): number {
  const id = nextId++
  toasts.value.push({ id, message, type, duration })
  if (duration > 0) {
    setTimeout(() => remove(id), duration)
  }
  return id
}

// Экспортируемые методы — используются в компонентах и утилитах
export const toast = {
  info: (msg: string, duration?: number) => push(msg, 'info', duration),
  success: (msg: string, duration?: number) => push(msg, 'success', duration),
  warning: (msg: string, duration?: number) => push(msg, 'warning', duration),
  error: (msg: string, duration?: number) => push(msg, 'error', duration),
  dismiss: remove,
  clear: () => { toasts.value = [] }
}

/**
 * Composables-обёртка: возвращает реактивный список и методы.
 * Можно использовать в setup():
 *   const { toasts, toast } = useToast()
 */
export function useToast() {
  return { toasts, toast, remove }
}
