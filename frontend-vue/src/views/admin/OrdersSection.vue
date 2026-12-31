<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ordersApi } from '@/api/orders'
import { useAuthStore } from '@/stores/auth'
import { toast } from '@/composables/useToast'
import { ORDER_STATUS_LABELS } from '@/utils/constants'
import { formatDate, formatPrice } from '@/utils/format'
import type { Order } from '@/types/models'
import { useSettingsStore } from '@/stores/settings'
import { showConfirm } from '@/composables/useConfirm'
import { exportOrdersXlsx, exportOrdersPdf } from '@/api/export'
import { downloadFile } from '@/utils/download'  
  
const auth = useAuthStore()
const settings = useSettingsStore()
const currency = computed(() => settings.tech.currency || '₽')
const items = ref<Order[]>([])
const loading = ref(false)
const detail = ref<Order | null>(null)

async function refresh(): Promise<void> {
  loading.value = true
  try {
    items.value = await ordersApi.list()
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
  finally { loading.value = false }
}

onMounted(refresh)

async function openDetail(o: Order): Promise<void> {
  try {
    detail.value = await ordersApi.get(o.id)
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

async function setStatus(id: number, status: string): Promise<void> {
  try {
    await ordersApi.setStatus(id, status)
    await refresh()
    if (detail.value && detail.value.id === id) detail.value.status = status as any
    toast.success('Статус обновлён')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

async function setComment(id: number, comment: string): Promise<void> {
  try {
    await ordersApi.setComment(id, comment)
    toast.success('Комментарий сохранён')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

async function remove(o: Order): Promise<void> {
  const ok = await showConfirm(`Удалить заявку ${o.order_num}?`, {
  icon: '🗑️', title: 'Удаление заявки', okClass: 'btn-admin-danger', okText: 'Удалить',
})
if (!ok) return
  try {
    await ordersApi.delete(o.id)
    await refresh()
    if (detail.value?.id === o.id) detail.value = null
    toast.success('Удалено')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

async function exportCsv(): Promise<void> {
  try {
    await downloadFile('/api/orders/export.csv', {}, 'orders-' + new Date().toISOString().slice(0, 10) + '.csv')
    toast.success('CSV скачан')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

async function exportXlsx(): Promise<void> {
  try {
    await exportOrdersXlsx(items.value, auth.user)
    toast.success('Excel скачан')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

async function exportPdf(): Promise<void> {
  try {
    await exportOrdersPdf(items.value, auth.user, settings.tech)
    toast.success('PDF готов — сохраните через окно печати')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}
  
function statusClass(s: string): string {
  return 'order-status os-' + s
}
function printPage(): void {
  window.print()
}
</script>

<template>
  <div>
    <div class="admin-toolbar">
     <div>
       <h2>Заявки</h2>
       <div class="sec-desc">Всего: {{ items.length }}</div>
     </div>
   <div style="display:flex;gap:8px;flex-wrap:wrap;">
     <button class="btn-admin-outline" @click="exportCsv">⬇ CSV</button>
     <button class="btn-admin-outline" @click="exportXlsx">⬇ Excel</button>
     <button class="btn-admin-primary" @click="exportPdf">🖨 PDF</button>
   </div>
 </div>

    <div class="admin-card" style="padding:0;overflow-x:auto;">
      <table class="admin-table">
        <thead>
          <tr>
            <th>№</th><th>Дата</th><th>Контакт</th><th>Организация</th>
            <th>Статус</th><th>Позиций</th><th>Сумма</th><th>Действия</th>
          </tr>
        </thead>
        <tbody>
          <tr v-if="loading">
            <td colspan="8" style="text-align:center;padding:24px;color:var(--text-muted);">Загрузка…</td>
          </tr>
          <tr v-else-if="!items.length">
            <td colspan="8" style="text-align:center;padding:24px;color:var(--text-muted);">Заявок пока нет</td>
          </tr>
          <tr v-for="o in items" :key="o.id">
            <td><strong>{{ o.order_num }}</strong></td>
            <td style="white-space:nowrap;">{{ formatDate(o.created_at) }}</td>
            <td>
              {{ o.contact }}
              <div v-if="o.phone" style="font-size:12px;color:var(--text-muted);">{{ o.phone }}</div>
            </td>
            <td>{{ o.company || '—' }}</td>
            <td><span :class="statusClass(o.status)">{{ ORDER_STATUS_LABELS[o.status] || o.status }}</span></td>
            <td>{{ (o.items || []).length }}</td>
            <td><strong>{{ formatPrice(o.total, currency) }}</strong></td>
            <td>
              <button class="btn-admin-outline" @click="openDetail(o)">Открыть</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Модалка заявки -->
    <div v-if="detail" class="admin-modal-overlay open" @click.self="detail = null">
      <div class="admin-modal">
        <button
          @click="detail = null"
          style="position:absolute;top:12px;right:12px;width:32px;height:32px;border-radius:50%;border:1px solid var(--border);background:#fff;font-size:18px;color:var(--text-muted);cursor:pointer;"
        >×</button>

        <h3>Заявка {{ detail.order_num }}</h3>
        <div class="modal-sub">{{ formatDate(detail.created_at) }}</div>

        <div class="form-grid">
          <div class="form-field"><span>Контакт</span><strong>{{ detail.contact }}</strong></div>
          <div class="form-field"><span>Телефон</span><strong>{{ detail.phone || '—' }}</strong></div>
          <div class="form-field"><span>Email</span><strong>{{ detail.email || '—' }}</strong></div>
          <div class="form-field"><span>Организация</span><strong>{{ detail.company || '—' }}</strong></div>
          <div class="form-field full"><span>Доставка</span><strong>{{ detail.delivery || '—' }}</strong></div>
        </div>

        <h4 style="margin-top:14px;">Позиции</h4>
        <table class="specs-table">
          <tr><td>Наименование</td><td>Кол-во</td><td>Цена</td></tr>
          <tr v-for="(i, idx) in (detail.items || [])" :key="idx">
            <td>{{ i.title }}</td>
            <td>{{ i.qty }}</td>
            <td>{{ i.price != null ? formatPrice(i.price, currency) : 'по запросу' }}</td>
          </tr>
        </table>

        <div style="font-size:18px;font-weight:800;color:var(--green-900);margin-top:10px;">
          Итого: {{ formatPrice(detail.total, currency) }}
        </div>

        <div class="form-grid" style="margin-top:14px;">
          <label class="form-field">Статус
            <select :value="detail.status" @change="setStatus(detail!.id, ($event.target as HTMLSelectElement).value)">
              <option v-for="(l, k) in ORDER_STATUS_LABELS" :key="k" :value="k">{{ l }}</option>
            </select>
          </label>
          <label class="form-field full">Комментарий менеджера
            <textarea
              :value="detail.admin_comment || ''"
              @change="setComment(detail!.id, ($event.target as HTMLTextAreaElement).value)"
            ></textarea>
          </label>
        </div>

        <div class="modal-actions">
          <button v-if="auth.isSuperadmin" class="btn-admin-danger" @click="remove(detail!)">Удалить</button>
          <button class="btn-admin-outline" @click="printPage">Печать</button>
          <button class="btn-admin-primary" @click="detail = null">Закрыть</button>
        </div>
      </div>
    </div>
  </div>
</template>
