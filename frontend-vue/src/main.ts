// ============================================
// Точка входа приложения
// Создание Vue-приложения, подключение Pinia, Router, обработчиков
// ============================================

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import { setOnUnauthorized, setOnPasswordChangeRequired } from '@/api/client'
import { useAuthStore } from '@/stores/auth'
import { toast } from '@/composables/useToast'
import '@/assets/styles/main.css'


const app = createApp(App)
const pinia = createPinia()

app.use(pinia)
app.use(router)

// --- Глобальная обработка 401 (истёк токен / отключён пользователь) ---
// Срабатывает при 401 на защищённом эндпоинте (кроме /auth/login).
// client.ts уже сбросил токен в localStorage — здесь сбрасываем state + редирект.
setOnUnauthorized(() => {
  const auth = useAuthStore()
  auth.logout()
  if (router.currentRoute.value.name !== 'home') {
    router.push('/')
  }
  toast.warning('Сессия истекла — войдите заново')
})

// --- Реакция на 403 password_change_required ---
// Любой запрос, отклонённый из-за несменённого пароля, поднимает флаг в сторе —
// AdminLayout сам покажет модалку смены пароля без перезагрузки.
setOnPasswordChangeRequired(() => {
  const auth = useAuthStore()
  if (auth.user) auth.user.must_change_password = 1
})


app.mount('#app')
