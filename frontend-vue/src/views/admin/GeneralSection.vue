<script setup lang="ts">
import { computed, ref } from 'vue'
import { settingsApi } from '@/api/settings'
import { useSettingsStore } from '@/stores/settings'
import { toast } from '@/composables/useToast'

const settings = useSettingsStore()
const g = computed(() => settings.general)

const form = ref({
  brandName: g.value.brandName || '',
  domain: g.value.domain || '',
  legalName: g.value.legalName || '',
  vatNote: g.value.vatNote || '',
  address: g.value.address || '',
  hours: g.value.hours || '',
  phone: g.value.phone || '',
  phone2: g.value.phone2 || '',
  email: g.value.email || '',
  priceListLabel: g.value.priceListLabel || '',
  fullAddress: g.value.fullAddress || '',
  ogrn: g.value.requisites?.ogrn || '',
  inn: g.value.requisites?.inn || '',
  kpp: g.value.requisites?.kpp || '',
  footerBottomLeft: g.value.footerBottomLeft || '',
  footerBottomRight: g.value.footerBottomRight || '',
})
const saving = ref(false)

async function save(): Promise<void> {
  saving.value = true
  try {
    const general = {
      brandName: form.value.brandName.trim(),
      domain: form.value.domain.trim(),
      legalName: form.value.legalName.trim(),
      vatNote: form.value.vatNote.trim(),
      address: form.value.address.trim(),
      hours: form.value.hours.trim(),
      phone: form.value.phone.trim(),
      phone2: form.value.phone2.trim(),
      email: form.value.email.trim(),
      priceListLabel: form.value.priceListLabel.trim(),
      fullAddress: form.value.fullAddress.trim(),
      requisites: {
        ogrn: form.value.ogrn.trim(),
        inn: form.value.inn.trim(),
        kpp: form.value.kpp.trim(),
      },
      footerBottomLeft: form.value.footerBottomLeft.trim(),
      footerBottomRight: form.value.footerBottomRight.trim(),
    }
    await settingsApi.update({ general })
    settings.general = general as any
    toast.success('Сохранено')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
  finally { saving.value = false }
}
</script>

<template>
  <div>
    <h2>Общие настройки</h2>
    <div class="sec-desc">Бренд, контакты, реквизиты.</div>

    <form @submit.prevent="save">
      <div class="admin-card">
        <h3>Бренд</h3>
        <div class="form-grid">
          <label class="form-field">Название бренда
            <input v-model="form.brandName" type="text" />
          </label>
          <label class="form-field">Подпись под логотипом
            <input v-model="form.domain" type="text" />
          </label>
          <label class="form-field">Юр. название
            <input v-model="form.legalName" type="text" />
          </label>
          <label class="form-field">Плашка НДС
            <input v-model="form.vatNote" type="text" />
          </label>
        </div>
      </div>

      <div class="admin-card">
        <h3>Контакты</h3>
        <div class="form-grid">
          <label class="form-field">Краткий адрес
            <input v-model="form.address" type="text" />
          </label>
          <label class="form-field">Режим работы
            <input v-model="form.hours" type="text" />
          </label>
          <label class="form-field">Телефон
            <input v-model="form.phone" type="text" />
          </label>
          <label class="form-field">Доп. телефон
            <input v-model="form.phone2" type="text" />
          </label>
          <label class="form-field">E-mail
            <input v-model="form.email" type="text" />
          </label>
          <label class="form-field">Подпись прайс-листа
            <input v-model="form.priceListLabel" type="text" />
          </label>
        </div>
      </div>

      <div class="admin-card">
        <h3>Реквизиты и подвал</h3>
        <div class="form-grid">
          <label class="form-field full">Полный адрес
            <input v-model="form.fullAddress" type="text" />
          </label>
          <label class="form-field">ОГРН
            <input v-model="form.ogrn" type="text" />
          </label>
          <label class="form-field">ИНН
            <input v-model="form.inn" type="text" />
          </label>
          <label class="form-field">КПП
            <input v-model="form.kpp" type="text" />
          </label>
          <label class="form-field full">Нижняя строка слева
            <input v-model="form.footerBottomLeft" type="text" />
          </label>
          <label class="form-field full">Нижняя строка справа
            <input v-model="form.footerBottomRight" type="text" />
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
