<script setup lang="ts">
import { computed } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { useAuthStore } from '@/stores/auth'
import { downloadPriceList } from '@/utils/priceList'
  
const settings = useSettingsStore()
const auth = useAuthStore()
const g = computed(() => settings.general)

async function returnToSelf(): Promise<void> {
  try {
    await auth.stopImpersonate()
    window.location.href = '/admin'
  } catch (e: any) { console.error(e) }
}

</script>

<template>
  <div v-if="auth.isImpersonating"
     style="display:flex;align-items:center;gap:12px;padding:8px 16px;background:#fff3cd;border-bottom:1px solid #f0d896;font-size:13px;">
    <span>Работаете как <strong>{{ auth.user?.name }}</strong> ({{ auth.user?.login }})</span>
    <button @click="returnToSelf"
            style="cursor:pointer;border:none;background:none;text-decoration:underline;color:#856404;">
      Вернуться
    </button>
  </div>

  <div class="topbar" v-if="settings.isVisible('topbar')">
    <div class="container topbar-inner">
      <div class="topbar-left">
        <span>📍 {{ g.address }}</span>
        <span>🕒 {{ g.hours }}</span>
        <span class="topbar-badge">{{ g.vatNote }}</span>
      </div>
      <div class="topbar-right">
        <a :href="'mailto:' + g.email">✉ {{ g.email }}</a>
        <a href="#" @click.prevent="downloadPriceList" style="color:#fff;font-weight:600;">
          ⬇ {{ g.priceListLabel || 'Скачать прайс-лист' }}
        </a>
        <div style="display:flex;align-items:center;gap:12px;">
          <template v-if="!auth.isAuthenticated">
            <RouterLink to="/admin" style="color:#fff;font-weight:600;">
              👤 Вход для сотрудников
            </RouterLink>
          </template>
          <template v-else>
            <RouterLink to="/admin" style="color:#fff;font-weight:600;">
              ⚙ Панель управления
            </RouterLink>
            <span style="opacity:.85;">{{ auth.user?.name }}</span>
            <a href="#" @click.prevent="auth.logout()" style="color:#ffd6d6;">Выйти</a>
          </template>
        </div>
      </div>
    </div>
  </div>
</template>
