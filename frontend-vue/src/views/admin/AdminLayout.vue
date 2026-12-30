<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useSettingsStore } from '@/stores/settings'
import { ADMIN_SECTIONS, type AdminSection } from '@/utils/constants'
import { toast } from '@/composables/useToast'
import AdminLogin from './AdminLogin.vue'
import ProductsSection from './ProductsSection.vue'
import CategoriesSection from './CategoriesSection.vue'
import SliderSection from './SliderSection.vue'
import NoticesSection from './NoticesSection.vue'
import ContentSection from './ContentSection.vue'
import OrdersSection from './OrdersSection.vue'
import PagesSection from './PagesSection.vue'
import MediaSection from './MediaSection.vue'
import CardsSection from './CardsSection.vue'
import AppearanceSection from './AppearanceSection.vue'
import GeneralSection from './GeneralSection.vue'
import TechSection from './TechSection.vue'
import RolesSection from './RolesSection.vue'
import UsersSection from './UsersSection.vue'
import BackupSection from './BackupSection.vue'
import LogsSection from './LogsSection.vue'
import ChangePasswordModal from './ChangePasswordModal.vue'

const auth = useAuthStore()
const settings = useSettingsStore()

const activeId = ref<string>('products')

/** Разделы, доступные текущему пользователю (по правам) */
const allowedSections = computed<AdminSection[]>(() => {
  return ADMIN_SECTIONS.filter(s => !s.perm || auth.can(s.perm))
})

/** Пока не сменён временный пароль — админка заблокирована */
const locked = computed(() => auth.isPasswordChangeRequired)


/** Компонент для текущей секции */
const sectionComponents: Record<string, any> = {
  products: ProductsSection,
  categories: CategoriesSection,
  slider: SliderSection,
  notices: NoticesSection,
  content: ContentSection,
  orders: OrdersSection,
  pages: PagesSection,
  media: MediaSection,
  cards: CardsSection,
  appearance: AppearanceSection,
  general: GeneralSection,
  tech: TechSection,
  roles: RolesSection,
  users: UsersSection,
  backup: BackupSection,
  logs: LogsSection,
}

const activeComponent = computed(() => sectionComponents[activeId.value] || null)

// Если после входа у пользователя нет права на активную секцию → переключить на первую доступную
watch(allowedSections, (list) => {
  if (list.length && !list.some(s => s.id === activeId.value)) {
    activeId.value = list[0].id
  }
}, { immediate: true })

async function onPasswordChanged(): Promise<void> {
  try {
    await auth.init() // перезапрос /auth/verify — свяжет состояние с сервером
  } catch (e) { console.error(e) }
}
  
function logout(): void {
  auth.logout()
  toast.info('Выход выполнен')
}
async function returnToSelf(): Promise<void> {
  try {
    await auth.stopImpersonate()
    window.location.href = '/admin'
  } catch (e: any) { console.error(e) }
}

</script>

<template>
  <!-- Не авторизован → форма логина -->
  <AdminLogin v-if="!auth.isAuthenticated" />

  <!-- Авторизован → админка -->
  <div v-else class="admin-overlay open">
    <!-- Баннер активной имперсонации -->
    <div v-if="auth.isImpersonating"
         style="display:flex;align-items:center;gap:12px;padding:10px 16px;background:#fff3cd;border-bottom:1px solid #f0d896;font-size:13px;">
      <span>Работаете как <strong>{{ auth.user?.name }}</strong> ({{ auth.user?.login }})</span>
      <button @click="returnToSelf"
              style="cursor:pointer;border:none;background:none;text-decoration:underline;color:#856404;">
        Вернуться
      </button>
    </div>

    <div class="admin-shell">
      <header class="admin-topbar">
        <div class="admin-brand">
          <div class="admin-logo" style="background:#fff;border:1px solid var(--border);">
            <img :src="settings.tech.logoUrl || '/images/logo-icon.png'" alt="" style="width:26px;height:26px;object-fit:contain;display:block;" />
          </div>
          <div>
            <strong>Панель управления</strong>
            <div style="font-size:12px;opacity:.8;">{{ settings.general.brandName }}</div>
          </div>
        </div>
        <div class="admin-user">
          <span class="role-badge">
            {{ auth.user?.role === 'superadmin' ? 'Суперадмин' : 'Администратор' }}
          </span>
          <span>{{ auth.user?.name }} ({{ auth.user?.login }})</span>
          <RouterLink to="/" class="btn-admin-ghost" style="text-decoration:none;">На сайт</RouterLink>
          <button class="btn-admin-ghost" @click="logout">Выйти</button>
        </div>
      </header>

      <div class="admin-main">
        <nav class="admin-nav">
          <button
            v-for="s in allowedSections"
            :key="s.id"
            :class="{ active: s.id === activeId }"
            :disabled="locked"
            @click="!locked && (activeId = s.id)"
          >
           <span>{{ s.icon }}</span> {{ s.label }}
          </button>
        </nav>

        <section class="admin-content" v-if="!locked">
       <component v-if="activeComponent" :is="activeComponent" />
        </section>
                <section class="admin-content" v-else>
          <div style="max-width:480px;margin:48px auto;text-align:center;">
            <h2 style="margin-bottom:12px;">Требуется смена пароля</h2>
            <p style="opacity:.75;">
              Войдите с временным паролем и задайте новый — до этого разделы панели недоступны.
            </p>
          </div>
        </section>

      </div>
    </div>

<ChangePasswordModal
  v-if="locked"
  :open="true"
  :closable="false"
  @close="onPasswordChanged"
/>

  </div>
</template>
