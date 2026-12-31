<script setup lang="ts">
import { ref } from 'vue'
import { backupApi } from '@/api/backup'
import { toast } from '@/composables/useToast'
import { showConfirm } from '@/composables/useConfirm'
  
const importing = ref(false)

async function downloadJson(): Promise<void> {
  try {
    const data = await backupApi.export()
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    a.download = 'backup-' + new Date().toISOString().slice(0, 10) + '.json'
    a.click()
    toast.success('Скачано')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

async function downloadOrdersCsv(): Promise<void> {
  try {
    const token = localStorage.getItem('tt_token') || ''
    const r = await fetch('/api/orders/export.csv', {
      headers: token ? { Authorization: 'Bearer ' + token } : {},
    })
    if (!r.ok) throw new Error('HTTP ' + r.status)
    const blob = await r.blob()
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = 'orders-' + new Date().toISOString().slice(0, 10) + '.csv'
    a.click()
    toast.success('Скачано')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

async function importFile(e: Event): Promise<void> {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (!f) return
  const text = await f.text()
  let data: any
  try { data = JSON.parse(text) } catch { toast.error('Ошибка JSON'); return }
  const ok = await showConfirm('Импортировать настройки из файла? Текущие данные будут перезаписаны.', {
  icon: '⚠️', title: 'Импорт бэкапа', okClass: 'btn-admin-danger', okText: 'Импортировать',
})
if (!ok) return
  importing.value = true
  try {
    await backupApi.import(data)
    toast.success('Импортировано. Обновите страницу (F5)')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
  finally { importing.value = false }
}
</script>

<template>
  <div>
    <h2>Бэкапы и сброс</h2>
    <div class="sec-desc">Экспорт/импорт настроек и данных, экспорт заявок.</div>

    <div class="admin-card">
      <h3>Экспорт JSON</h3>
      <button class="btn-admin-primary" @click="downloadJson">⬇ Скачать JSON</button>
    </div>

    <div class="admin-card">
      <h3>Экспорт заявок CSV</h3>
      <button class="btn-admin-primary" @click="downloadOrdersCsv">⬇ Скачать CSV</button>
    </div>

    <div class="admin-card">
      <h3>Импорт JSON</h3>
      <input type="file" accept=".json,application/json" :disabled="importing" @change="importFile" />
    </div>
  </div>
</template>
