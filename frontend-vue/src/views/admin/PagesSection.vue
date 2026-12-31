<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { pagesApi } from '@/api/pages'
import { toast } from '@/composables/useToast'
import type { Page } from '@/types/models'
import QuillEditor from '@/components/QuillEditor.vue'
import { showConfirm } from '@/composables/useConfirm'  
  
const items = ref<Page[]>([])
const modalOpen = ref(false)
const editing = ref<Page | null>(null)
const form = ref<Record<string, any>>({})
const saving = ref(false)
const formError = ref('')

async function refresh(): Promise<void> {
  try { items.value = await pagesApi.list() }
  catch (e: any) { toast.error(e?.message || 'Ошибка') }
}
onMounted(refresh)

function openCreate(): void {
  editing.value = null
  formError.value = ''
  form.value = {
    title: '', slug: '', content: '', sort_order: 0,
    seo_title: '', seo_description: '', active: true,
  }
  modalOpen.value = true
}

function openEdit(p: Page): void {
  editing.value = p
  formError.value = ''
  form.value = {
    title: p.title,
    slug: p.slug,
    content: p.content,
    sort_order: p.sort_order,
    seo_title: p.seo_title || '',
    seo_description: p.seo_description || '',
    active: !!p.active,
  }
  modalOpen.value = true
}

function closeModal(): void { modalOpen.value = false }

async function save(): Promise<void> {
  formError.value = ''
  if (!form.value.title?.trim()) { formError.value = 'Заголовок обязателен'; return }
  saving.value = true
  try {
    const data: any = {
      title: form.value.title.trim(),
      content: form.value.content,
      sort_order: Number(form.value.sort_order) || 0,
      seo_title: form.value.seo_title.trim(),
      seo_description: form.value.seo_description.trim(),
      active: form.value.active,
    }
    if (form.value.slug?.trim()) data.slug = form.value.slug.trim()
    if (editing.value) await pagesApi.update(editing.value.id, data)
    else await pagesApi.create(data)
    modalOpen.value = false
    await refresh()
    toast.success('Сохранено')
  } catch (e: any) { formError.value = e?.message || 'Ошибка' }
  finally { saving.value = false }
}

async function remove(p: Page): Promise<void> {
  const ok = await showConfirm(`Удалить «${p.title}»?`, {
  icon: '🗑️', title: 'Удаление страницы', okClass: 'btn-admin-danger', okText: 'Удалить',
})
if (!ok) return
  try {
    await pagesApi.delete(p.id)
    await refresh()
    toast.success('Удалено')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}
</script>

<template>
  <div>
    <div class="admin-toolbar">
      <div>
        <h2>Страницы</h2>
        <div class="sec-desc">Статические страницы: /p/:slug</div>
      </div>
      <button class="btn-admin-primary" @click="openCreate">+ Новая страница</button>
    </div>

    <div class="admin-card" style="padding:0;overflow-x:auto;">
      <table class="admin-table">
        <thead>
          <tr><th>Заголовок</th><th>Slug</th><th>Статус</th><th>Порядок</th><th>Действия</th></tr>
        </thead>
        <tbody>
          <tr v-for="p in items" :key="p.id">
            <td><strong>{{ p.title }}</strong></td>
            <td>{{ p.slug }}</td>
            <td>
              <span class="tag-badge" :class="p.active ? 'tag-green' : 'tag-gray'">
                {{ p.active ? 'Опубликована' : 'Скрыта' }}
              </span>
            </td>
            <td>{{ p.sort_order }}</td>
            <td>
              <button class="btn-admin-outline" @click="openEdit(p)">Изменить</button>
              <button class="btn-admin-danger" @click="remove(p)">Удалить</button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div v-if="modalOpen" class="admin-modal-overlay open" @click.self="closeModal">
      <div class="admin-modal">
        <button
          @click="closeModal"
          style="position:absolute;top:12px;right:12px;width:32px;height:32px;border-radius:50%;border:1px solid var(--border);background:#fff;font-size:18px;color:var(--text-muted);cursor:pointer;"
        >×</button>
        <h3>{{ editing ? 'Редактирование' : 'Новая страница' }}</h3>

        <form @submit.prevent="save">
          <div class="form-grid">
            <label class="form-field full">Заголовок *
              <input v-model="form.title" type="text" required />
            </label>
            <label class="form-field">Slug
              <input v-model="form.slug" type="text" placeholder="пусто — сгенерируется" />
            </label>
            <label class="form-field">Порядок
              <input v-model.number="form.sort_order" type="number" />
            </label>
           <div class="form-field full">
             Содержимое
           <QuillEditor v-model="form.content" placeholder="Введите содержимое страницы…" />
           </div>
            <label class="form-field full">SEO Title
              <input v-model="form.seo_title" type="text" />
            </label>
            <label class="form-field full">SEO Description
              <input v-model="form.seo_description" type="text" />
            </label>
            <label class="form-field full" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);font-size:13.5px;">
              <input v-model="form.active" type="checkbox" style="accent-color:var(--green-700);width:16px;height:16px;" />
              Активна
            </label>
          </div>

          <div v-if="formError" class="form-error">{{ formError }}</div>

          <div class="modal-actions">
            <button type="button" class="btn-admin-outline" @click="closeModal">Отмена</button>
            <button type="submit" class="btn-admin-primary" :disabled="saving">
              {{ saving ? 'Сохранение…' : 'Сохранить' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
