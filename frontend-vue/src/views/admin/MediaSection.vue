<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { mediaApi } from '@/api/media'
import { uploadApi } from '@/api/upload'
import { toast } from '@/composables/useToast'
import type { MediaItem } from '@/types/models'
import { showConfirm } from '@/composables/useConfirm'
  
const items = ref<MediaItem[]>([])
const query = ref('')

async function refresh(): Promise<void> {
  try { items.value = await mediaApi.list(60) }
  catch (e: any) { toast.error(e?.message || 'Ошибка') }
}
onMounted(refresh)

async function upload(e: Event): Promise<void> {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (!f) return
  try {
    await uploadApi.upload(f)
    toast.success('Загружено')
    await refresh()
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

async function saveAlt(m: MediaItem, alt: string): Promise<void> {
  try {
    await mediaApi.updateAlt(m.id, alt)
    m.alt = alt
    toast.success('ALT сохранён')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

async function remove(m: MediaItem): Promise<void> {
  const ok = await showConfirm('Удалить файл?', {
  icon: '🗑️', title: 'Удаление файла', okClass: 'btn-admin-danger', okText: 'Удалить',
})
if (!ok) return
  try {
    await mediaApi.delete(m.id)
    await refresh()
    toast.success('Удалено')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

async function copyUrl(url: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(url)
    toast.success('URL скопирован')
  } catch { toast.error('Не удалось скопировать') }
}

function visible(m: MediaItem): boolean {
  const q = query.value.trim().toLowerCase()
  if (!q) return true
  return (m.original_name || '').toLowerCase().includes(q) || (m.alt || '').toLowerCase().includes(q)
}
</script>

<template>
  <div>
    <div class="admin-toolbar">
      <div>
        <h2>Медиабиблиотека</h2>
        <div class="sec-desc">Загруженные изображения.</div>
      </div>
      <div style="display:flex;gap:8px;">
        <input class="admin-search" v-model="query" placeholder="Поиск..." />
        <input type="file" accept="image/*" @change="upload" />
      </div>
    </div>

    <div class="media-grid">
      <div v-for="m in items.filter(visible)" :key="m.id" class="media-card">
        <img :src="m.url" :alt="m.alt || ''" />
        <div class="media-actions">
          <input
            class="media-alt"
            :value="m.alt || ''"
            placeholder="ALT"
            @change="saveAlt(m, ($event.target as HTMLInputElement).value)"
          />
          <button class="btn-admin-outline" @click="copyUrl(m.url)">Копировать URL</button>
          <button class="btn-admin-danger" @click="remove(m)">Удалить</button>
        </div>
      </div>
    </div>
  </div>
</template>
