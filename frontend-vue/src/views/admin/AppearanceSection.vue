<script setup lang="ts">
import { computed, ref } from 'vue'
import { settingsApi } from '@/api/settings'
import { useSettingsStore } from '@/stores/settings'
import { toast } from '@/composables/useToast'

const settings = useSettingsStore()
const v = computed(() => settings.visibility)

const colorsForm = ref({
  primary: settings.colors.primary || '#388e3c',
  accent: settings.colors.accent || '#f59e0b',
})

const labels: Record<string, string> = {
  topbar: 'Верхняя панель',
  rateNotice: 'Плашка о ценах',
  subnav: 'Меню под шапкой',
  slider: 'Слайдер',
  hero: 'Hero-баннер',
  rfq: 'Форма запроса',
  b2b: 'Блок B2B',
  sidebarCard: 'Инфо-карточка сайдбара',
  footer: 'Подвал',
}

const visForm = ref<Record<string, boolean>>(
  Object.fromEntries(Object.keys(labels).map(k => [k, v.value[k as keyof typeof v.value] !== false]))
)
const saving = ref(false)

async function save(): Promise<void> {
  saving.value = true
  try {
    const colors = { primary: colorsForm.value.primary, accent: colorsForm.value.accent }
    const visibility: Record<string, boolean> = {}
    for (const k of Object.keys(labels)) visibility[k] = visForm.value[k] !== false
    await settingsApi.update({ colors, visibility })
    settings.colors = colors as any
    settings.visibility = visibility as any
    settings.applyTheme()
    toast.success('Обновлено')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
  finally { saving.value = false }
}
</script>

<template>
  <div>
    <h2>Внешний вид и разделы</h2>
    <div class="sec-desc">Цвета сайта и видимость блоков.</div>

    <form @submit.prevent="save">
      <div class="admin-card">
        <h3>Цвета сайта</h3>
        <div class="form-grid">
          <label class="form-field">Основной цвет
            <input type="color" v-model="colorsForm.primary" />
          </label>
          <label class="form-field">Акцент
            <input type="color" v-model="colorsForm.accent" />
          </label>
        </div>
      </div>

      <div class="admin-card">
        <h3>Видимость разделов</h3>
        <div class="vis-grid">
          <label v-for="(label, k) in labels" :key="k">
            <input type="checkbox" v-model="visForm[k]" style="accent-color:var(--green-700);width:16px;height:16px;" />
            {{ label }}
          </label>
        </div>
      </div>

      <div style="display:flex;justify-content:flex-end;">
        <button type="submit" class="btn-admin-primary" style="padding:11px 22px;" :disabled="saving">
          {{ saving ? 'Сохранение…' : 'Сохранить' }}
        </button>
      </div>
    </form>
  </div>
</template>
