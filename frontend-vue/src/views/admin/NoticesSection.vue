<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { noticesApi } from '@/api/notices'
import { useNoticesStore } from '@/stores/content'
import { toast } from '@/composables/useToast'
import { NOTICE_PAGE_LABELS, NOTICE_PRESETS, NOTICE_SLOT_LABELS } from '@/utils/constants'
import type { Notice } from '@/types/models'
import { showConfirm } from '@/composables/useConfirm'
  
const noticesStore = useNoticesStore()

const items = ref<Notice[]>([])
const modalOpen = ref(false)
const editing = ref<Notice | null>(null)
const form = ref<Record<string, any>>({})
const saving = ref(false)
const formError = ref('')

async function refresh(): Promise<void> {
  try {
    // Загружаем из bootstrap (notices приходят оттуда)
    const r = await fetch('/api/bootstrap', {
      headers: { Authorization: 'Bearer ' + (localStorage.getItem('tt_token') || '') },
    })
    const data = await r.json()
    items.value = data.notices || []
    noticesStore.load(items.value)
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

onMounted(refresh)

function openCreate(): void {
  editing.value = null
  formError.value = ''
  form.value = {
    title: '', text: '', right_text: '',
    slot: 'topbar-bottom', pages: 'all',
    bg_color: '#fff8e6', text_color: '#6b4e00', border_color: '#f3dfb0',
    showBorder: true,
    font_weight: '500', font_size: 13,
    link_text: '', link_url: '',
    enabled: true, starts_at: '', ends_at: '',
  }
  modalOpen.value = true
}

function openEdit(n: Notice): void {
  editing.value = n
  formError.value = ''
  form.value = {
    title: n.title || '',
    text: n.text,
    right_text: n.right_text || '',
    slot: n.slot,
    pages: n.pages,
    bg_color: n.bg_color,
    text_color: n.text_color,
    border_color: n.border_color || '#f3dfb0',
    showBorder: !!n.border_color,
    font_weight: n.font_weight,
    font_size: n.font_size,
    link_text: n.link_text || '',
    link_url: n.link_url || '',
    enabled: !!n.enabled,
    starts_at: n.starts_at ? String(n.starts_at).replace(' ', 'T').slice(0, 16) : '',
    ends_at: n.ends_at ? String(n.ends_at).replace(' ', 'T').slice(0, 16) : '',
  }
  modalOpen.value = true
}

function closeModal(): void { modalOpen.value = false }

function applyPreset(key: keyof typeof NOTICE_PRESETS): void {
  const p = NOTICE_PRESETS[key]
  form.value.bg_color = p.bg
  form.value.text_color = p.text
  form.value.border_color = p.border
  form.value.showBorder = true
}

async function save(): Promise<void> {
  formError.value = ''
  if (!form.value.text?.trim()) { formError.value = 'Текст обязателен'; return }
  saving.value = true
  try {
    const data: any = {
      title: form.value.title?.trim() || null,
      text: form.value.text.trim(),
      right_text: form.value.right_text?.trim() || null,
      slot: form.value.slot,
      pages: form.value.pages,
      bg_color: form.value.bg_color,
      text_color: form.value.text_color,
      border_color: form.value.showBorder ? form.value.border_color : null,
      font_weight: String(form.value.font_weight),
      font_size: Number(form.value.font_size),
      link_text: form.value.link_text?.trim() || null,
      link_url: form.value.link_url?.trim() || null,
      enabled: form.value.enabled,
      starts_at: form.value.starts_at ? form.value.starts_at.replace('T', ' ') + ':00' : null,
      ends_at: form.value.ends_at ? form.value.ends_at.replace('T', ' ') + ':00' : null,
    }
    if (editing.value) await noticesApi.update(editing.value.id, data)
    else await noticesApi.create(data)
    modalOpen.value = false
    await refresh()
    toast.success('Сохранено')
  } catch (e: any) { formError.value = e?.message || 'Ошибка' }
  finally { saving.value = false }
}

async function remove(n: Notice): Promise<void> {
  const ok = await showConfirm(`Удалить «${n.title || n.text.slice(0, 40)}»?`, {
  icon: '🗑️', title: 'Удаление плашки', okClass: 'btn-admin-danger', okText: 'Удалить',
})
if (!ok) return
  try {
    await noticesApi.delete(n.id)
    await refresh()
    toast.success('Удалено')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

async function move(idx: number, dir: number): Promise<void> {
  const ni = idx + dir
  if (ni < 0 || ni >= items.value.length) return
  const ids = items.value.map(x => x.id)
  const [m] = ids.splice(idx, 1); ids.splice(ni, 0, m)
  try {
    await noticesApi.reorder(ids)
    await refresh()
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

function previewStyle(): Record<string, string> {
  return {
    background: form.value.bg_color || '#fff8e6',
    color: form.value.text_color || '#6b4e00',
    fontWeight: String(form.value.font_weight || '500'),
    fontSize: (Number(form.value.font_size) || 13) + 'px',
    padding: '8px 14px',
    borderBottom: form.value.showBorder ? `1px solid ${form.value.border_color}` : 'none',
    borderRadius: '6px',
  }
}
</script>

<template>
  <div>
    <div class="admin-toolbar">
      <div>
        <h2>Плашки и уведомления</h2>
        <div class="sec-desc">Информационные полосы: цены, акции, предупреждения.</div>
      </div>
      <button class="btn-admin-primary" @click="openCreate">+ Создать плашку</button>
    </div>

    <div v-if="!items.length" class="admin-card" style="text-align:center;color:var(--text-muted);padding:30px;">
      Плашек пока нет.
    </div>

    <div v-for="(n, idx) in items" :key="n.id" class="admin-card">
      <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;flex-wrap:wrap;">
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          <strong>{{ n.title || n.text.slice(0, 60) }}</strong>
          <span class="tag-badge tag-gray">{{ NOTICE_SLOT_LABELS[n.slot] || n.slot }}</span>
          <span class="tag-badge tag-gray">{{ NOTICE_PAGE_LABELS[n.pages] || n.pages }}</span>
          <span class="tag-badge" :class="n.enabled ? 'tag-green' : 'tag-gray'">
            {{ n.enabled ? 'Активна' : 'Скрыта' }}
          </span>
        </div>
        <div style="display:flex;gap:6px;">
          <button class="btn-admin-outline" style="padding:4px 8px;" :disabled="idx === 0" @click="move(idx, -1)">↑</button>
          <button class="btn-admin-outline" style="padding:4px 8px;" :disabled="idx === items.length - 1" @click="move(idx, 1)">↓</button>
          <button class="btn-admin-outline" @click="openEdit(n)">Изменить</button>
          <button class="btn-admin-danger" @click="remove(n)">Удалить</button>
        </div>
      </div>

      <div
        :style="{
          background: n.bg_color,
          color: n.text_color,
          borderBottom: n.border_color ? '1px solid ' + n.border_color : 'none',
          fontWeight: n.font_weight,
          fontSize: n.font_size + 'px',
          padding: '6px 10px',
          borderRadius: '6px',
          marginTop: '8px',
        }"
      >
        <strong v-if="n.title">{{ n.title }}</strong> {{ n.text }}
        <span v-if="n.right_text" style="float:right;opacity:.85;">{{ n.right_text }}</span>
      </div>
    </div>

    <div v-if="modalOpen" class="admin-modal-overlay open" @click.self="closeModal">
      <div class="admin-modal">
        <button
          @click="closeModal"
          style="position:absolute;top:12px;right:12px;width:32px;height:32px;border-radius:50%;border:1px solid var(--border);background:#fff;font-size:18px;color:var(--text-muted);cursor:pointer;"
        >×</button>
        <h3>{{ editing ? 'Редактирование плашки' : 'Новая плашка' }}</h3>

        <form @submit.prevent="save">
          <div class="form-grid">
            <label class="form-field full">Заголовок
              <input v-model="form.title" type="text" placeholder="Актуальные цены" />
            </label>
            <label class="form-field full">Текст *
              <input v-model="form.text" type="text" required />
            </label>
            <label class="form-field full">Доп. текст справа
              <input v-model="form.right_text" type="text" />
            </label>
            <label class="form-field">Расположение
              <select v-model="form.slot">
                <option v-for="(l, k) in NOTICE_SLOT_LABELS" :key="k" :value="k">{{ l }}</option>
              </select>
            </label>
            <label class="form-field">Показывать на
              <select v-model="form.pages">
                <option v-for="(l, k) in NOTICE_PAGE_LABELS" :key="k" :value="k">{{ l }}</option>
              </select>
            </label>
            <label class="form-field">Шрифт
              <select v-model="form.font_weight">
                <option value="400">Обычный</option>
                <option value="500">Средний</option>
                <option value="600">Полужирный</option>
                <option value="700">Жирный</option>
              </select>
            </label>
            <label class="form-field">Размер
              <select v-model.number="form.font_size">
                <option :value="12">12</option>
                <option :value="13">13</option>
                <option :value="14">14</option>
                <option :value="15">15</option>
              </select>
            </label>
          </div>

          <div class="admin-card" style="margin-top:14px;">
            <h4 style="font-size:14px;color:var(--green-900);margin-bottom:10px;">Оформление</h4>
            <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px;">
              <button type="button" class="btn-admin-outline" @click="applyPreset('info')">📘 Инфо</button>
              <button type="button" class="btn-admin-outline" @click="applyPreset('warning')">⚠️ Предупреждение</button>
              <button type="button" class="btn-admin-outline" @click="applyPreset('danger')">🔴 Красный</button>
              <button type="button" class="btn-admin-outline" @click="applyPreset('success')">✅ Успех</button>
            </div>
            <div class="form-grid">
              <label class="form-field">Фон
                <input type="color" v-model="form.bg_color" />
              </label>
              <label class="form-field">Текст
                <input type="color" v-model="form.text_color" />
              </label>
              <label class="form-field">Рамка снизу
                <input type="color" v-model="form.border_color" />
              </label>
              <label class="form-field" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);margin-top:22px;">
                <input type="checkbox" v-model="form.showBorder" style="accent-color:var(--green-700);width:16px;height:16px;" />
                Показывать рамку
              </label>
            </div>
          </div>

          <div class="admin-card">
            <h4 style="font-size:14px;color:var(--green-900);margin-bottom:10px;">Ссылка</h4>
            <div class="form-grid">
              <label class="form-field">Текст ссылки
                <input v-model="form.link_text" type="text" />
              </label>
              <label class="form-field">URL
                <input v-model="form.link_url" type="text" placeholder="/p/delivery" />
              </label>
            </div>
          </div>

          <div class="admin-card">
            <h4 style="font-size:14px;color:var(--green-900);margin-bottom:10px;">Период показа</h4>
            <div class="form-grid">
              <label class="form-field">С
                <input type="datetime-local" v-model="form.starts_at" />
              </label>
              <label class="form-field">По
                <input type="datetime-local" v-model="form.ends_at" />
              </label>
            </div>
          </div>

          <label class="form-field full" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);margin-top:6px;">
            <input type="checkbox" v-model="form.enabled" style="accent-color:var(--green-700);width:16px;height:16px;" />
            Активна
          </label>

          <h4 style="margin-top:16px;font-size:14px;color:var(--green-900);">Предпросмотр</h4>
          <div :style="previewStyle()" style="margin-top:6px;">
            <strong v-if="form.title">{{ form.title }}</strong> {{ form.text }}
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
