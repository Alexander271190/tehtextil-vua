<script setup lang="ts">
import { computed, ref } from 'vue'
import { settingsApi } from '@/api/settings'
import { useSettingsStore } from '@/stores/settings'
import { toast } from '@/composables/useToast'

const settings = useSettingsStore()
const c = computed(() => settings.cardSettings)

const form = ref({
  columns: c.value.columns || 3,
  thumbHeight: c.value.thumbHeight || 175,
  bgColor: c.value.bgColor || '#ffffff',
  borderColor: c.value.borderColor || '#dfe6e2',
  priceColor: c.value.priceColor || '#1b4332',
  radius: c.value.radius ?? 14,
  showSpecs: c.value.showSpecs !== false,
  showBadge: c.value.showBadge !== false,
  hoverLift: c.value.hoverLift !== false,
})
const saving = ref(false)

async function save(): Promise<void> {
  saving.value = true
  try {
    const cfg = {
      columns: Number(form.value.columns) || 3,
      thumbHeight: Math.max(100, Math.min(320, Number(form.value.thumbHeight) || 175)),
      bgColor: form.value.bgColor,
      borderColor: form.value.borderColor,
      priceColor: form.value.priceColor,
      radius: Math.max(0, Math.min(32, Number(form.value.radius) || 14)),
      showSpecs: form.value.showSpecs,
      showBadge: form.value.showBadge,
      hoverLift: form.value.hoverLift,
    }
    await settingsApi.update({ cardSettings: cfg })
    settings.cardSettings = cfg
    settings.applyCardSettings()
    toast.success('Применено')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
  finally { saving.value = false }
}
</script>

<template>
  <div>
    <h2>Карточки товаров</h2>
    <div class="sec-desc">Размер, цвет и отображение элементов карточек.</div>

    <form @submit.prevent="save">
      <div class="admin-card">
        <h3>Сетка и размер</h3>
        <div class="form-grid">
          <label class="form-field">Колонок
            <select v-model.number="form.columns">
              <option :value="2">2</option>
              <option :value="3">3</option>
              <option :value="4">4</option>
            </select>
          </label>
          <label class="form-field">Высота фото, px
            <input type="number" v-model.number="form.thumbHeight" min="100" max="320" />
          </label>
          <label class="form-field">Скругление, px
            <input type="number" v-model.number="form.radius" min="0" max="32" />
          </label>
          <label class="form-field" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);margin-top:22px;">
            <input type="checkbox" v-model="form.hoverLift" style="accent-color:var(--green-700);width:16px;height:16px;" />
            Приподнимать при наведении
          </label>
        </div>
      </div>

      <div class="admin-card">
        <h3>Цвета</h3>
        <div class="form-grid">
          <label class="form-field">Фон карточки
            <input type="color" v-model="form.bgColor" />
          </label>
          <label class="form-field">Рамка
            <input type="color" v-model="form.borderColor" />
          </label>
          <label class="form-field">Цена
            <input type="color" v-model="form.priceColor" />
          </label>
        </div>
      </div>

      <div class="admin-card">
        <h3>Элементы</h3>
        <div class="vis-grid">
          <label><input type="checkbox" v-model="form.showSpecs" /> Характеристики (чипы)</label>
          <label><input type="checkbox" v-model="form.showBadge" /> Метки (В наличии / Рулон)</label>
        </div>
      </div>

      <div style="display:flex;justify-content:flex-end;">
        <button type="submit" class="btn-admin-primary" style="padding:11px 22px;" :disabled="saving">
          {{ saving ? 'Сохранение…' : 'Сохранить и применить' }}
        </button>
      </div>
    </form>
  </div>
</template>
