<script setup lang="ts">
import { computed, ref } from 'vue'
import { settingsApi } from '@/api/settings'
import { useSettingsStore } from '@/stores/settings'
import { toast } from '@/composables/useToast'

const settings = useSettingsStore()
const c = computed(() => settings.content)
const d = computed(() => settings.delivery)

const form = ref({
  heroTag: c.value.heroTag || '',
  heroTitle: c.value.heroTitle || '',
  heroSubtitle: c.value.heroSubtitle || '',
  heroFeatures: (c.value.heroFeatures || []).join('\n'),
  heroBtn1: c.value.heroBtn1 || '',
  heroBtn2: c.value.heroBtn2 || '',
  rfqTitle: c.value.rfqTitle || '',
  rfqSubtitle: c.value.rfqSubtitle || '',
  rfqOptions: (c.value.rfqOptions || []).join('\n'),
  deliveryOptions: (d.value.deliveryOptions || []).join('\n'),
  b2bItems: (c.value.b2bItems || []).map(it => ({ ...it })),
})
const saving = ref(false)

function lines(s: string): string[] {
  return s.split('\n').map(x => x.trim()).filter(Boolean)
}

async function save(): Promise<void> {
  saving.value = true
  try {
    const content = {
      ...c.value,
      heroTag: form.value.heroTag.trim(),
      heroTitle: form.value.heroTitle.trim(),
      heroSubtitle: form.value.heroSubtitle.trim(),
      heroFeatures: lines(form.value.heroFeatures),
      heroBtn1: form.value.heroBtn1.trim(),
      heroBtn2: form.value.heroBtn2.trim(),
      rfqTitle: form.value.rfqTitle.trim(),
      rfqSubtitle: form.value.rfqSubtitle.trim(),
      rfqOptions: lines(form.value.rfqOptions),
      b2bItems: form.value.b2bItems,
    }
    const delivery = {
      ...d.value,
      deliveryOptions: lines(form.value.deliveryOptions).length ? lines(form.value.deliveryOptions) : ['Самовывоз'],
    }
    await settingsApi.update({ content, delivery })
    settings.content = content as any
    settings.delivery = delivery as any
    toast.success('Сохранено')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
  finally { saving.value = false }
}
</script>

<template>
  <div>
    <h2>Контент и доставка</h2>
    <div class="sec-desc">Тексты главной, преимущества B2B, варианты доставки.</div>

    <form @submit.prevent="save">
      <div class="admin-card">
        <h3>Главный экран (Hero)</h3>
        <div class="form-grid">
          <label class="form-field full">Плашка
            <input v-model="form.heroTag" type="text" />
          </label>
          <label class="form-field full">Заголовок H1
            <textarea v-model="form.heroTitle"></textarea>
          </label>
          <label class="form-field full">Подзаголовок
            <textarea v-model="form.heroSubtitle"></textarea>
          </label>
          <label class="form-field full">Преимущества (по строке)
            <textarea v-model="form.heroFeatures"></textarea>
          </label>
          <label class="form-field">Текст 1-й кнопки
            <input v-model="form.heroBtn1" type="text" />
          </label>
          <label class="form-field">Текст 2-й кнопки
            <input v-model="form.heroBtn2" type="text" />
          </label>
          <label class="form-field">Заголовок формы
            <input v-model="form.rfqTitle" type="text" />
          </label>
          <label class="form-field">Подзаголовок формы
            <input v-model="form.rfqSubtitle" type="text" />
          </label>
          <label class="form-field full">Варианты в форме (по строке)
            <textarea v-model="form.rfqOptions"></textarea>
          </label>
        </div>
      </div>

      <div class="admin-card">
        <h3>Блок преимуществ B2B</h3>
        <div class="form-grid">
          <div
            v-for="(it, i) in form.b2bItems"
            :key="i"
            class="form-field full"
            style="border:1px solid var(--border);border-radius:8px;padding:10px;background:#fafcfb;"
          >
            <div style="display:grid;grid-template-columns:80px 1fr;gap:8px;">
              <label class="form-field">Иконка
                <input v-model="it.icon" type="text" maxlength="4" />
              </label>
              <label class="form-field">Заголовок
                <input v-model="it.title" type="text" />
              </label>
            </div>
            <label class="form-field">Описание
              <input v-model="it.desc" type="text" />
            </label>
          </div>
        </div>
      </div>

      <div class="admin-card">
        <h3>Доставка</h3>
        <div class="form-grid">
          <label class="form-field full">Варианты доставки (по строке)
            <textarea v-model="form.deliveryOptions" style="min-height:120px;"></textarea>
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
