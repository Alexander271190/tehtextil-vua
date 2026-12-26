<script setup lang="ts">
import { computed, ref } from 'vue'
import { settingsApi } from '@/api/settings'
import { useSettingsStore } from '@/stores/settings'
import { toast } from '@/composables/useToast'

const settings = useSettingsStore()
const t = computed(() => settings.tech)

const form = ref({
  siteTitle: t.value.siteTitle || '',
  metaDescription: t.value.metaDescription || '',
  customCss: t.value.customCss || '',
  analyticsCode: t.value.analyticsCode || '',
  maintenanceMode: !!t.value.maintenanceMode,
  maintenanceText: t.value.maintenanceText || '',
  ordersEnabled: t.value.ordersEnabled !== false,
  showRecommended: t.value.showRecommended !== false,
  recommendedTitle: t.value.recommendedTitle || 'Рекомендуем',
  recommendedCount: t.value.recommendedCount || 4,
})
const saving = ref(false)

async function save(): Promise<void> {
  saving.value = true
  try {
    const tech = {
      ...t.value,
      siteTitle: form.value.siteTitle.trim(),
      metaDescription: form.value.metaDescription.trim(),
      customCss: form.value.customCss,
      analyticsCode: form.value.analyticsCode,
      maintenanceMode: form.value.maintenanceMode,
      maintenanceText: form.value.maintenanceText.trim(),
      ordersEnabled: form.value.ordersEnabled,
      showRecommended: form.value.showRecommended,
      recommendedTitle: form.value.recommendedTitle.trim() || 'Рекомендуем',
      recommendedCount: Math.max(1, Math.min(12, Number(form.value.recommendedCount) || 4)),
    }
    await settingsApi.update({ tech })
    settings.tech = tech as any
    settings.applyTechSettings()
    toast.success('Сохранено')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
  finally { saving.value = false }
}
</script>

<template>
  <div>
    <h2>Технические настройки</h2>
    <div class="sec-desc">SEO, CSS, аналитика, техобслуживание.</div>

    <form @submit.prevent="save">
      <div class="admin-card">
        <h3>SEO</h3>
        <div class="form-grid">
          <label class="form-field full">Title
            <input v-model="form.siteTitle" type="text" />
          </label>
          <label class="form-field full">Description
            <textarea v-model="form.metaDescription"></textarea>
          </label>
        </div>
      </div>

      <div class="admin-card">
        <h3>Приём заказов и «Рекомендуем»</h3>
        <div class="form-grid">
          <label class="form-field full" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);">
            <input type="checkbox" v-model="form.ordersEnabled" style="accent-color:var(--green-700);width:16px;height:16px;" />
            Принимать онлайн-заказы (если выкл — кнопки «Позвонить», корзина скрыта)
          </label>
          <label class="form-field" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);">
            <input type="checkbox" v-model="form.showRecommended" style="accent-color:var(--green-700);width:16px;height:16px;" />
            Показывать блок «Рекомендуем»
          </label>
          <label class="form-field">Заголовок
            <input v-model="form.recommendedTitle" type="text" />
          </label>
          <label class="form-field">Кол-во
            <input v-model.number="form.recommendedCount" type="number" min="1" max="12" />
          </label>
        </div>
      </div>

      <div class="admin-card">
        <h3>Коды</h3>
        <div class="form-grid">
          <label class="form-field full">Custom CSS
            <textarea v-model="form.customCss" style="min-height:120px;font-family:monospace;"></textarea>
          </label>
          <label class="form-field full">Код аналитики
            <textarea v-model="form.analyticsCode" style="min-height:120px;font-family:monospace;"></textarea>
          </label>
        </div>
      </div>

      <div class="admin-card">
        <h3>Техобслуживание</h3>
        <div class="form-grid">
          <label class="form-field" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);">
            <input type="checkbox" v-model="form.maintenanceMode" style="accent-color:var(--green-700);width:16px;height:16px;" />
            Включить
          </label>
          <label class="form-field full">Текст для посетителей
            <textarea v-model="form.maintenanceText"></textarea>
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
