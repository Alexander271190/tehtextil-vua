<script setup lang="ts">
import { RouterView, useRoute } from 'vue-router'
import { fetchPublicBootstrap, fetchAdminBootstrap } from '@/api/bootstrap'
import { useAuthStore } from '@/stores/auth'
import { useSettingsStore } from '@/stores/settings'
import { useCatalogStore } from '@/stores/catalog'
import { useNoticesStore, useSlidesStore, usePagesStore } from '@/stores/content'
import { useCartStore } from '@/stores/cart'
import { toast } from '@/composables/useToast'
import SiteTopbar from '@/components/layout/SiteTopbar.vue'
import SiteHeader from '@/components/layout/SiteHeader.vue'
import SiteSubnav from '@/components/layout/SiteSubnav.vue'
import SiteFooter from '@/components/layout/SiteFooter.vue'
import NoticeBar from '@/components/NoticeBar.vue'
import ProductModal from '@/components/product/ProductModal.vue'
import CartDrawer from '@/components/cart/CartDrawer.vue' 
import ToastHost from '@/components/ToastHost.vue'
import ConfirmHost from '@/components/ConfirmHost.vue'
import PromptHost from '@/components/PromptHost.vue'  
import MaintenanceOverlay from '@/components/MaintenanceOverlay.vue'
import { useIdleLock } from '@/composables/useIdleLock'
import { computed, onMounted, onUnmounted, ref } from 'vue'
  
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
const isAdminRoute = computed(() => route.path.startsWith('/admin'))
useIdleLock()  

// ─── Актуализация прав при возврате на вкладку ───────────────
let _lastFocusInit = 0

function refreshPerms(): void {
  if (!auth.isAuthenticated) return
  // Фокус и visibilitychange срабатывают вместе — гасим дубль в пределах 5 секунд
  if (Date.now() - _lastFocusInit < 5000) return
  _lastFocusInit = Date.now()
  auth.init().catch(() => {})
}

const onFocus = () => refreshPerms()
const onVisible = () => {
  if (document.visibilityState === 'visible') refreshPerms()
}
  
onMounted(async () => {
  if (sessionStorage.getItem('session_expired')) {
    sessionStorage.removeItem('session_expired')
    toast.info('Сессия истекла — войдите заново')
  }
  window.addEventListener('focus', onFocus)
  document.addEventListener('visibilitychange', onVisible)
  try {
    await auth.init()
    const data = auth.isAuthenticated
      ? await fetchAdminBootstrap()
      : await fetchPublicBootstrap()
    settings.load(data.settings)
    catalog.load(data.products, data.categories)
    notices.load(data.notices)
    slides.load(data.slides)
    pages.load(data.pages)
    cart.pruneMissing()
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
    <template v-if="!isAdminRoute">
      <SiteTopbar />
      <NoticeBar slot="topbar-bottom" />
      <SiteHeader />
      <SiteSubnav />
      <NoticeBar slot="header-bottom" />
    </template>


    <main>
      <RouterView />
    </main>

    <template v-if="!isAdminRoute">
      <NoticeBar slot="footer-top" />
      <SiteFooter />
    </template>

    <CartDrawer />
    <ProductModal />
    <ToastHost />
    <ConfirmHost />
    <PromptHost />
    <MaintenanceOverlay v-if="settings.isMaintenance && !auth.isAuthenticated" />
  </template>
</template>

<style>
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
</style>
