<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import { fetchPublicBootstrap } from '@/api/bootstrap'
import { useAuthStore } from '@/stores/auth'
import { useSettingsStore } from '@/stores/settings'
import { useCatalogStore } from '@/stores/catalog'
import { useNoticesStore, useSlidesStore, usePagesStore } from '@/stores/content'
import { useCartStore } from '@/stores/cart'
import { toast } from '@/composables/useToast'
import ToastHost from '@/components/ToastHost.vue'
import MaintenanceOverlay from '@/components/MaintenanceOverlay.vue'

const loading = ref(true)
const error = ref<string | null>(null)

const auth = useAuthStore()
const settings = useSettingsStore()
const catalog = useCatalogStore()
const notices = useNoticesStore()
const slides = useSlidesStore()
const pages = usePagesStore()
const cart = useCartStore()

const route = useRoute()

onMounted(async () => {
  try {
    // 1. Восстановить сессию (если токен в localStorage)
    await auth.init()

    // 2. Загрузить публичный bootstrap
    const data = await fetchPublicBootstrap()

    // 3. Разложить по сторам
    settings.load(data.settings)
    catalog.load(data.products, data.categories)
    notices.load(data.notices)
    slides.load(data.slides)
    pages.load(data.pages)

    // 4. Удалить из корзины товары, которых больше нет в каталоге
    cart.pruneMissing()

    // 5. Применить тему и настройки
    settings.applyTheme()
    settings.applyCardSettings()
    settings.applyTechSettings()
  } catch (e: any) {
    console.error('[app] bootstrap failed:', e)
    error.value = e?.message || 'Не удалось загрузить данные'
    toast.error('Ошибка загрузки: ' + (e?.message || 'неизвестная'))
  } finally {
    loading.value = false
  }
})

function reloadPage(): void {
  window.location.reload()
}
</script>

<template>
  <div v-if="loading" class="app-loading">
    <div class="app-loading__spinner"></div>
    <p>Загрузка…</p>
  </div>

  <div v-else-if="error" class="app-error">
    <h2>Не удалось загрузить сайт</h2>
    <p>{{ error }}</p>
      <button @click="reloadPage">Повторить</button>
  </div>

  <template v-else>
    <!-- Layout-компоненты будут добавлены позже. Пока — простой заголовок и подвал -->
    <header class="app-stub-header">
      <div class="container">
        <strong>{{ settings.general.brandName || 'ТехТекстиль' }}</strong>
        —
        <a href="/">Главная</a>
        &nbsp;|&nbsp;
        <a href="/katalog">Каталог</a>
      </div>
    </header>

    <main>
      <RouterView />
    </main>

    <footer class="app-stub-footer">
      <div class="container">
        <small>
          © {{ settings.general.footerBottomLeft || 'ТехТекстиль' }}
        </small>
      </div>
    </footer>

    <!-- Toast-уведомления -->
    <ToastHost />

    <!-- Заглушка при maintenance mode (только для незалогиненных) -->
    <MaintenanceOverlay v-if="settings.isMaintenance && !auth.isAuthenticated" />
  </template>
</template>

<style>
/* Временные стили для stub-шапки/подвала. Заменится на SiteHeader/SiteFooter позже. */
.app-loading,
.app-error {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 12px;
  padding: 24px;
  text-align: center;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
  color: #18211d;
  background: #f4f6f5;
}
.app-loading__spinner {
  width: 36px; height: 36px;
  border: 3px solid #dfe6e2;
  border-top-color: #388e3c;
  border-radius: 50%;
  animation: spin 0.9s linear infinite;
}
@keyframes spin { to { transform: rotate(360deg); } }
.app-error button {
  background: #388e3c; color: #fff; border: none;
  padding: 10px 18px; border-radius: 8px;
  font-weight: 600; cursor: pointer;
}

.app-stub-header {
  background: #fff;
  border-bottom: 1px solid #dfe6e2;
  padding: 14px 0;
  font-size: 14px;
}
.app-stub-header a { color: #388e3c; text-decoration: none; margin-right: 8px; }
.app-stub-header a:hover { text-decoration: underline; }

.app-stub-footer {
  background: #f0f3f1;
  border-top: 1px solid #dfe6e2;
  padding: 24px 0;
  font-size: 13px;
  color: #5a6760;
  margin-top: 40px;
}
</style>
