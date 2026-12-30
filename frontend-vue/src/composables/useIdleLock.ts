// ============================================
// Авто-разлогин по неактивности (пункт 4)
// Таймер сбрасывается на любое действие пользователя.
// ============================================
import { watch } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useSettingsStore } from '@/stores/settings'
import { toast } from '@/composables/useToast'

const EVENTS: (keyof DocumentEventMap)[] = ['click', 'keydown', 'mousemove', 'touchstart', 'visibilitychange']
const THROTTLE_MS = 30_000 // не чаще раза в 30 сек — чтобы не дёргать таймер на каждый пиксель мыши

export function useIdleLock(): void {
  const auth = useAuthStore()
  const settings = useSettingsStore()

  let timer: ReturnType<typeof setTimeout> | null = null
  let lastActivity = 0

  function timeoutMs(): number {
    const min = Number(settings.tech?.idleTimeoutMinutes) || 30
    return Math.max(1, min) * 60 * 1000
  }

  function reset(): void {
    lastActivity = Date.now()
    if (timer) clearTimeout(timer)
    timer = setTimeout(check, timeoutMs())
  }

  function check(): void {
    // если settings успели обновиться за время простоя — пересчитываем остаток
    const remaining = lastActivity + timeoutMs() - Date.now()
    if (remaining > 0) { timer = setTimeout(check, remaining); return }
    doLogout()
  }

  function doLogout(): void {
    if (!auth.isAuthenticated) return
    auth.logout()
    toast.info('Сессия завершена из-за неактивности')
    window.location.href = '/admin'
  }

  function onActivity(): void {
    if (!auth.isAuthenticated) return
    const now = Date.now()
    if (now - lastActivity < THROTTLE_MS) return
    reset()
  }

  // при входе / выходе / имперсонации таймер перезапускается
  watch(() => auth.user?.id, (id) => {
    if (timer) { clearTimeout(timer); timer = null }
    if (id) reset()
  }, { immediate: true })

  EVENTS.forEach(e => document.addEventListener(e, onActivity, { passive: true }))
}
