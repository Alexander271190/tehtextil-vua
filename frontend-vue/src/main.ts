// ============================================
// Точка входа приложения
// Создание Vue-приложения, подключение Pinia, Router, обработчиков
// ============================================

import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import { setOnUnauthorized } from '@/api/client'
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

app.mount('#app')
