<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { PasswordPolicy } from '@/types/models'
import { settingsApi } from '@/api/settings'
import { useSettingsStore } from '@/stores/settings'
import { toast } from '@/composables/useToast'
import { authApi } from '@/api/auth'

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
  passwordMinLength: t.value.passwordMinLength ?? 8,
  passwordMaxLength: t.value.passwordMaxLength ?? 64,
  passwordRequireLower: t.value.passwordRequireLower !== false,
  passwordRequireUpper: t.value.passwordRequireUpper !== false,
  passwordRequireDigit: t.value.passwordRequireDigit !== false,
  passwordRequireSpecial: t.value.passwordRequireSpecial !== false,
  passwordForbidSpaces: t.value.passwordForbidSpaces !== false,
  impersonationMode: t.value.impersonationMode || 'admin',
  idleTimeoutMinutes: t.value.idleTimeoutMinutes ?? 30,
 smtp: {
    host: t.value.smtp?.host || '',
    port: t.value.smtp?.port ?? 587,
    user: t.value.smtp?.user || '',
    pass: t.value.smtp?.pass || '',
    from: t.value.smtp?.from || '',
    to:   t.value.smtp?.to   || '',
  },
 telegram: {
    token: t.value.telegram?.token || '',
    chatId: t.value.telegram?.chatId || '',
  },
  exportHeaderEnabled: t.value.exportHeaderEnabled || false,
  exportHeaderText: t.value.exportHeaderText || '',
  exportHeaderAlign: t.value.exportHeaderAlign || 'left',
})

const saving = ref(false)
const policy = ref<PasswordPolicy | null>(null)

onMounted(async () => {
  try {
    const res = await authApi.getPasswordPolicy()
    policy.value = res as unknown as PasswordPolicy
  } catch { /* не критично: покажем пустой блок */ }
})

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
      passwordMinLength: Math.max(4, Number(form.value.passwordMinLength) || 8),
      passwordMaxLength: Math.max(Number(form.value.passwordMinLength) + 1, Number(form.value.passwordMaxLength) || 64),
      passwordRequireLower: form.value.passwordRequireLower,
      passwordRequireUpper: form.value.passwordRequireUpper,
      passwordRequireDigit: form.value.passwordRequireDigit,
      passwordRequireSpecial: form.value.passwordRequireSpecial,
      passwordForbidSpaces: form.value.passwordForbidSpaces,
      impersonationMode: ['off', 'admin', 'all_admins'].includes(form.value.impersonationMode)
        ? form.value.impersonationMode : 'admin',
      idleTimeoutMinutes: Math.max(1, Math.min(1440, Number(form.value.idleTimeoutMinutes) || 30)),
      smtp: {
        host: form.value.smtp.host.trim(),
        port: Math.max(1, Math.min(65535, Number(form.value.smtp.port) || 587)),
        user: form.value.smtp.user.trim(),
        pass: form.value.smtp.pass,
        from: form.value.smtp.from.trim(),
        to:   form.value.smtp.to.trim(),
      },
      telegram: {
        token: form.value.telegram.token.trim(),
        chatId: form.value.telegram.chatId.trim(),
      },
      exportHeaderEnabled: form.value.exportHeaderEnabled,
      exportHeaderText: form.value.exportHeaderText.trim(),
      exportHeaderAlign: ['left', 'center', 'right'].includes(form.value.exportHeaderAlign)
        ? form.value.exportHeaderAlign : 'left',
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
        <h3>Парольная политика</h3>
        <div class="sec-desc" v-if="policy">
          Сейчас действует: от {{ policy.minLength }} до {{ policy.maxLength }} символов
        </div>
        <div class="form-grid">
          <label class="form-field">Мин. длина
            <input v-model.number="form.passwordMinLength" type="number" min="4" max="64" />
          </label>
          <label class="form-field">Макс. длина
            <input v-model.number="form.passwordMaxLength" type="number" min="5" max="128" />
          </label>
          <label class="form-field" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);">
            <input type="checkbox" v-model="form.passwordRequireLower" style="accent-color:var(--green-700);width:16px;height:16px;" />
            Строчные буквы
          </label>
          <label class="form-field" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);">
            <input type="checkbox" v-model="form.passwordRequireUpper" style="accent-color:var(--green-700);width:16px;height:16px;" />
            Заглавные буквы
          </label>
          <label class="form-field" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);">
            <input type="checkbox" v-model="form.passwordRequireDigit" style="accent-color:var(--green-700);width:16px;height:16px;" />
            Цифры
          </label>
          <label class="form-field" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);">
            <input type="checkbox" v-model="form.passwordRequireSpecial" style="accent-color:var(--green-700);width:16px;height:16px;" />
            Спецсимволы
          </label>
          <label class="form-field" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);">
            <input type="checkbox" v-model="form.passwordForbidSpaces" style="accent-color:var(--green-700);width:16px;height:16px;" />
            Запретить пробелы
          </label>
        </div>
      </div>

      <div class="admin-card">
        <h3>Безопасность сессий</h3>
        <div class="form-grid">
          <label class="form-field full">Имперсонация — кто может входить от имени пользователей
            <select v-model="form.impersonationMode">
              <option value="off">Выключена</option>
              <option value="admin">Только суперадмин</option>
              <option value="all_admins">Суперадмин и администраторы</option>
            </select>
            <span class="sec-desc">Запись в историю действий: «Имперсонация» и «Завершение имперсонации».</span>
          </label>
          <label class="form-field">Авто-разлогин, мин (простой)
            <input v-model.number="form.idleTimeoutMinutes" type="number" min="1" max="1440" />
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

            <div class="admin-card">
        <h3>Почта (SMTP)</h3>
        <div class="form-grid">
          <label class="form-field">Хост
            <input v-model="form.smtp.host" type="text" />
          </label>
          <label class="form-field">Порт
            <input v-model.number="form.smtp.port" type="number" min="1" max="65535" />
          </label>
          <label class="form-field">Логин
            <input v-model="form.smtp.user" type="text" />
          </label>
          <label class="form-field">Пароль
            <input v-model="form.smtp.pass" type="password" autocomplete="new-password" />
          </label>
          <label class="form-field">От кого (From)
            <input v-model="form.smtp.from" type="text" placeholder="noreply@tehtextil.ru" />
          </label>
          <label class="form-field">Кому (To)
            <input v-model="form.smtp.to" type="text" placeholder="zakaz@tehtextil.ru" />
          </label>
        </div>
      </div>

      <div class="admin-card">
        <h3>Telegram</h3>
        <div class="form-grid">
          <label class="form-field">Токен бота
            <input v-model="form.telegram.token" type="text" placeholder="123456:ABC-DEF..." />
          </label>
          <label class="form-field">Chat ID
            <input v-model="form.telegram.chatId" type="text" placeholder="-1001234567890" />
          </label>
        </div>
      </div>

      
      <div class="admin-card">
        <h3>Шапка отчётов (Excel / PDF)</h3>
        <div class="sec-desc">
          Многострочный текст вверху каждого отчёта: реквизиты, адрес, слоган.
          Первая строка — жирная, выравнивание применяется ко всем строкам.
        </div>
        <div class="form-grid">
          <label class="form-field full" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);">
            <input type="checkbox" v-model="form.exportHeaderEnabled" style="accent-color:var(--green-700);width:16px;height:16px;" />
            Показывать шапку в отчётах
          </label>
          <label class="form-field">Выравнивание
            <select v-model="form.exportHeaderAlign">
              <option value="left">По левому краю</option>
              <option value="center">По центру</option>
              <option value="right">По правому краю</option>
            </select>
          </label>
          <label class="form-field full">Текст шапки
            <textarea
              v-model="form.exportHeaderText"
              style="min-height:90px;"
              placeholder="ООО «ТехТекстиль»&#10;660010, г. Красноярск, ул. Затонская 18&#10;+7 (391) 213-18-26"
            ></textarea>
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
