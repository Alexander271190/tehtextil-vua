<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { logApi } from '@/api/log'
import { useAuthStore } from '@/stores/auth'
import { toast } from '@/composables/useToast'
import ErrorsSection from '@/components/ErrorsSection.vue'
import { showConfirm } from '@/composables/useConfirm'
  
const auth = useAuthStore()
const tab = ref<'audit' | 'errors'>('audit')
const items = ref<any[]>([])
const loading = ref(false)

async function refresh(): Promise<void> {
  loading.value = true
  try { items.value = await logApi.list(200) }
  catch (e: any) { toast.error(e?.message || 'Ошибка') }
  finally { loading.value = false }
}
onMounted(refresh)

async function clearAll(): Promise<void> {
  const ok = await showConfirm('Очистить журнал полностью? Это действие нельзя отменить.', {
  icon: '🗑️', title: 'Очистка журнала', okClass: 'btn-admin-danger', okText: 'Очистить',
})
if (!ok) return
  try {
    await logApi.clear()
    await refresh()
    toast.success('Очищено')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

function fmt(d: string): string {
  if (!d) return ''
  try { return new Date(d).toLocaleString('ru-RU') } catch { return d }
}
</script>

<template>
  <div>
    <div class="admin-toolbar">
      <div class="admin-tabs">
        <button class="admin-tab" :class="{ active: tab === 'audit' }" @click="tab = 'audit'">
          Журнал действий
        </button>
        <button class="admin-tab" :class="{ active: tab === 'errors' }" @click="tab = 'errors'">
          Журнал ошибок
        </button>
      </div>
      <button v-if="auth.isSuperadmin && tab === 'audit'" class="btn-admin-danger" @click="clearAll">
        Очистить
      </button>
    </div>
    <div v-if="tab === 'audit'" class="sec-desc">Последние 200 действий.</div>
    <template v-if="tab === 'audit'">
      <div class="admin-card" style="padding:0;overflow-x:auto;">
        <table class="admin-table">

        <thead>
          <tr><th>Время</th><th>Пользователь</th><th>Действие</th><th>Детали</th></tr>
        </thead>
        <tbody>
          <tr v-if="loading">
            <td colspan="4" style="text-align:center;padding:24px;color:var(--text-muted);">Загрузка…</td>
          </tr>
          <tr v-else-if="!items.length">
            <td colspan="4" style="text-align:center;padding:24px;color:var(--text-muted);">Пусто</td>
          </tr>
          <tr v-for="l in items" :key="l.id">
            <td style="white-space:nowrap;">{{ fmt(l.created_at) }}</td>
            <td>{{ l.user_name }}</td>
            <td><strong>{{ l.action }}</strong></td>
            <td>{{ l.details }}</td>
          </tr>
        </tbody>
      </table>
      </div>
    </template>

    <ErrorsSection v-else />
  </div>
</template>
