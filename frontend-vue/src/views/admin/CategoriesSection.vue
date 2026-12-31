<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { categoriesApi } from '@/api/categories'
import { useCatalogStore } from '@/stores/catalog'
import { toast } from '@/composables/useToast'
import type { Category } from '@/types/models'
import { showConfirm } from '@/composables/useConfirm'  

const catalog = useCatalogStore()
const items = ref<Category[]>([])
const newName = ref('')

async function refresh(): Promise<void> {
  try {
    items.value = await categoriesApi.list()
    catalog.categories = items.value
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

onMounted(refresh)

async function rename(c: Category, value: string): Promise<void> {
  const v = value.trim()
  if (!v || v === c.name) return
  try {
    await categoriesApi.update(c.id, { name: v })
    await refresh()
    toast.success('Переименовано')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

async function add(): Promise<void> {
  const v = newName.value.trim()
  if (!v) return
  try {
    await categoriesApi.create({ name: v })
    newName.value = ''
    await refresh()
    toast.success('Категория добавлена')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

async function remove(c: Category): Promise<void> {
  const ok = await showConfirm(`Удалить «${c.name}»?`, {
  icon: '🗑️', title: 'Удаление категории', okClass: 'btn-admin-danger', okText: 'Удалить',
})
if (!ok) return
  try {
    await categoriesApi.delete(c.id)
    await refresh()
    toast.success('Удалено')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

async function toggleEnabled(c: Category): Promise<void> {
  try {
    await categoriesApi.setEnabled(c.id, !c.enabled)
    await refresh()
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

function count(c: Category): number {
  return catalog.products.filter(p => p.category_id === c.id).length
}
</script>

<template>
  <div>
    <div class="admin-toolbar">
      <div>
        <h2>Категории</h2>
        <div class="sec-desc">Название можно менять прямо в списке.</div>
      </div>
    </div>

    <div class="admin-card">
      <div
        v-for="c in items"
        :key="c.id"
        style="display:flex;align-items:center;gap:10px;padding:8px 0;border-bottom:1px solid #eef2ef;flex-wrap:wrap;"
      >
        <input
          type="text"
          :value="c.name"
          style="flex:1;min-width:180px;padding:7px 10px;border:1px solid var(--border);border-radius:6px;font-size:13.5px;"
          @change="rename(c, ($event.target as HTMLInputElement).value)"
        />
        <span class="tag-badge tag-gray">{{ count(c) }} тов.</span>
        <button
          class="btn-admin-outline"
          :style="{ padding: '4px 8px', fontSize: '12px' }"
          @click="toggleEnabled(c)"
        >{{ c.enabled ? '👁 Видна' : '🚫 Скрыта' }}</button>
        <button class="btn-admin-danger" @click="remove(c)">Удалить</button>
      </div>

      <form @submit.prevent="add" style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap;">
        <input
          v-model="newName"
          type="text"
          class="admin-search"
          placeholder="Новая категория"
          style="flex:1;min-width:220px;"
          required
        />
        <button type="submit" class="btn-admin-primary">+ Добавить</button>
      </form>
    </div>
  </div>
</template>
