<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { slidesApi } from '@/api/slides'
import { uploadApi } from '@/api/upload'
import { settingsApi } from '@/api/settings'
import { useSettingsStore } from '@/stores/settings'
import { useSlidesStore } from '@/stores/content'
import { useAuthStore } from '@/stores/auth'
import { toast } from '@/composables/useToast'
import { SLIDE_ART_LABELS, SLIDE_ARTS } from '@/utils/constants'
import type { Slide, SliderSettings } from '@/types/models'
import { showConfirm } from '@/composables/useConfirm'
  
const settings = useSettingsStore()
const slidesStore = useSlidesStore()
const auth = useAuthStore()

const items = ref<Slide[]>([])
const modalOpen = ref(false)
const editing = ref<Slide | null>(null)
const form = ref<Record<string, any>>({})
const saving = ref(false)
const formError = ref('')

// Глобальные настройки слайдера (только суперадмин)
const cfg = ref<SliderSettings>({
  autoplay: settings.slider.autoplay !== false,
  interval: settings.slider.interval || 4500,
  height: settings.slider.height || 320,
  effect: settings.slider.effect === 'slide' ? 'slide' : 'fade',
  showArrows: settings.slider.showArrows !== false,
  showDots: settings.slider.showDots !== false,
})
  
const canEdit = computed(() => auth.can('slider.edit'))
const isSuper = computed(() => auth.isSuperadmin)

async function refresh(): Promise<void> {
  try {
    items.value = await slidesApi.list()
    slidesStore.load(items.value)
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

onMounted(refresh)

function openCreate(): void {
  editing.value = null
  formError.value = ''
  form.value = {
    title: '', caption: '', link: '#catalog', art: 'cottonField',
    image: '', active: true, badge: '', cta1_text: '', cta1_link: '',
    cta2_text: '', cta2_action: '', image_alt: '',
    start_at: '', end_at: '',
  }
  modalOpen.value = true
}

function openEdit(s: Slide): void {
  editing.value = s
  formError.value = ''
  form.value = {
    title: s.title || '',
    caption: s.caption || '',
    link: s.link || '#catalog',
    art: s.art || 'cottonField',
    image: s.image || '',
    active: !!s.active,
    badge: s.badge || '',
    cta1_text: s.cta1_text || '',
    cta1_link: s.cta1_link || '',
    cta2_text: s.cta2_text || '',
    cta2_action: s.cta2_action || '',
    image_alt: s.image_alt || '',
    start_at: s.start_at ? String(s.start_at).replace(' ', 'T').slice(0, 16) : '',
    end_at: s.end_at ? String(s.end_at).replace(' ', 'T').slice(0, 16) : '',
  }
  modalOpen.value = true
}

function closeModal(): void { modalOpen.value = false }

async function save(): Promise<void> {
  formError.value = ''
  saving.value = true
  try {
    const data: any = {
      title: form.value.title.trim(),
      caption: form.value.caption.trim(),
      link: form.value.link.trim() || '#catalog',
      art: form.value.art,
      image: form.value.image.trim(),
      active: form.value.active ? 1 : 0,
      badge: form.value.badge.trim() || null,
      cta1_text: form.value.cta1_text.trim() || null,
      cta1_link: form.value.cta1_link.trim() || null,
      cta2_text: form.value.cta2_text.trim() || null,
      cta2_action: form.value.cta2_action.trim() || null,
      image_alt: form.value.image_alt.trim() || null,
      start_at: form.value.start_at ? form.value.start_at.replace('T', ' ') + ':00' : null,
      end_at: form.value.end_at ? form.value.end_at.replace('T', ' ') + ':00' : null,
    }
    if (editing.value) await slidesApi.update(editing.value.id, data)
    else await slidesApi.create(data)
    modalOpen.value = false
    await refresh()
    toast.success('Сохранено')
  } catch (e: any) {
    formError.value = e?.message || 'Ошибка'
  } finally {
    saving.value = false
  }
}

async function remove(s: Slide): Promise<void> {
  const ok = await showConfirm('Удалить слайд?', {
  icon: '🗑️', title: 'Удаление слайда', okClass: 'btn-admin-danger', okText: 'Удалить',
})
if (!ok) return
  try {
    await slidesApi.delete(s.id)
    await refresh()
    toast.success('Удалено')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

async function move(idx: number, dir: number): Promise<void> {
  const n = idx + dir
  if (n < 0 || n >= items.value.length) return
  const ids = items.value.map(s => s.id)
  const [m] = ids.splice(idx, 1); ids.splice(n, 0, m)
  try {
    await slidesApi.reorder(ids)
    await refresh()
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

async function uploadImage(e: Event): Promise<void> {
  const f = (e.target as HTMLInputElement).files?.[0]
  if (!f) return
  try {
    const r = await uploadApi.upload(f)
    form.value.image = r.url
    toast.success('Фото загружено')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

async function saveSliderSettings(): Promise<void> {
  try {
    await settingsApi.update({ slider: cfg.value })
    await settings.load({ ...settings.$state, slider: cfg.value } as any)
    toast.success('Настройки сохранены')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

function previewStyle(s: Slide): Record<string, string> {
  return s.image
    ? { backgroundImage: `url('${s.image}')`, backgroundSize: 'cover', backgroundPosition: 'center' }
    : { background: SLIDE_ARTS[s.art] || SLIDE_ARTS.cottonField }
}

function formPreviewStyle(): Record<string, string> {
  const v = form.value.image
  if (v) return { backgroundImage: `url('${v}')`, backgroundSize: 'cover', backgroundPosition: 'center' }
  return { background: SLIDE_ARTS[form.value.art] || SLIDE_ARTS.cottonField }
}
</script>

<template>
  <div v-if="!canEdit">
    <h2>Слайдер</h2>
    <div class="sec-desc">Раздел отключён</div>
  </div>

  <div v-else>
    <div class="admin-toolbar">
      <div>
        <h2>Слайдер на главной</h2>
        <div class="sec-desc">Порядок можно менять стрелками.</div>
      </div>
      <button class="btn-admin-primary" @click="openCreate">+ Добавить слайд</button>
    </div>

    <!-- Глобальные настройки (только суперадмин) -->
    <form v-if="isSuper" class="admin-card" @submit.prevent="saveSliderSettings">
      <h3>Глобальные настройки слайдера</h3>
      <div class="form-grid">
        <label class="form-field" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);">
          <input type="checkbox" v-model="cfg.autoplay" style="accent-color:var(--green-700);width:16px;height:16px;" />
          Автопрокрутка
        </label>
        <label class="form-field">Интервал, мс
          <input type="number" v-model.number="cfg.interval" min="1500" step="500" />
        </label>
        <label class="form-field">Высота, px
          <input type="number" v-model.number="cfg.height" min="180" max="650" step="10" />
        </label>
        <label class="form-field">Эффект
          <select v-model="cfg.effect">
            <option value="fade">Затухание</option>
            <option value="slide">Слайд</option>
          </select>
        </label>
        <label class="form-field" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);">
          <input type="checkbox" v-model="cfg.showArrows" style="accent-color:var(--green-700);width:16px;height:16px;" />
          Стрелки
        </label>
        <label class="form-field" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);">
          <input type="checkbox" v-model="cfg.showDots" style="accent-color:var(--green-700);width:16px;height:16px;" />
          Точки
        </label>
      </div>
      <div class="modal-actions" style="justify-content:flex-start;">
        <button type="submit" class="btn-admin-primary">Сохранить</button>
      </div>
    </form>

    <!-- Список слайдов -->
    <div class="admin-card">
      <div v-if="!items.length" style="text-align:center;padding:26px;color:var(--text-muted);">
        Слайдов нет
      </div>

      <div
        v-for="(s, idx) in items"
        :key="s.id"
        style="display:flex;gap:12px;align-items:center;padding:10px 0;border-bottom:1px solid #eef2ef;flex-wrap:wrap;"
      >
        <div class="admin-slide-thumb" :style="previewStyle(s)"></div>
        <div style="flex:1;min-width:180px;">
          <strong>{{ s.title || 'Без заголовка' }}</strong>
          <div style="font-size:12.5px;color:var(--text-muted);">{{ s.caption }}</div>
          <div style="font-size:12px;color:var(--text-muted);">Ссылка: {{ s.link || '#catalog' }}</div>
        </div>
        <span class="tag-badge" :class="s.active ? 'tag-green' : 'tag-gray'">
          {{ s.active ? 'Активен' : 'Скрыт' }}
        </span>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn-admin-outline" style="padding:4px 8px;" :disabled="idx === 0" @click="move(idx, -1)">↑</button>
          <button class="btn-admin-outline" style="padding:4px 8px;" :disabled="idx === items.length - 1" @click="move(idx, 1)">↓</button>
          <button class="btn-admin-outline" @click="openEdit(s)">Изменить</button>
          <button class="btn-admin-danger" @click="remove(s)">Удалить</button>
        </div>
      </div>
    </div>

    <!-- Модалка -->
    <div v-if="modalOpen" class="admin-modal-overlay open" @click.self="closeModal">
      <div class="admin-modal">
        <button
          @click="closeModal"
          style="position:absolute;top:12px;right:12px;width:32px;height:32px;border-radius:50%;border:1px solid var(--border);background:#fff;font-size:18px;color:var(--text-muted);cursor:pointer;"
        >×</button>
        <h3>{{ editing ? 'Редактирование слайда' : 'Новый слайд' }}</h3>
        <div class="modal-sub">Фото заменяет стандартную иллюстрацию.</div>

        <form @submit.prevent="save">
          <div class="form-grid">
            <label class="form-field full">Заголовок
              <input v-model="form.title" type="text" />
            </label>
            <label class="form-field full">Подпись
              <input v-model="form.caption" type="text" />
            </label>
            <label class="form-field">Ссылка
              <input v-model="form.link" type="text" placeholder="#catalog или /katalog/brezent" />
            </label>
            <label class="form-field">Иллюстрация
              <select v-model="form.art">
                <option v-for="(label, key) in SLIDE_ART_LABELS" :key="key" :value="key">{{ label }}</option>
              </select>
            </label>
            <div class="form-field full">
              Фото слайда
              <input type="file" accept="image/*" @change="uploadImage" />
              <input v-model="form.image" type="text" placeholder="URL или загруженный файл" style="margin-top:6px;" />
              <div class="slide-preview-box" :style="formPreviewStyle()"></div>
            </div>
            <label class="form-field full" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);font-size:13.5px;">
              <input v-model="form.active" type="checkbox" style="accent-color:var(--green-700);width:16px;height:16px;" />
              Активен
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
