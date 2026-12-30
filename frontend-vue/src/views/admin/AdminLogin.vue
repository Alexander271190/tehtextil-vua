<script setup lang="ts">
import { ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { toast } from '@/composables/useToast'
import { useSettingsStore } from '@/stores/settings'
import ChangePasswordModal from '@/components/admin/ChangePasswordModal.vue'

const auth = useAuthStore()
const settings = useSettingsStore()
const login = ref('')
const password = ref('')
const loading = ref(false)
const error = ref('')
const showPasswordChange = ref(false)

async function submit(): Promise<void> {
  error.value = ''
  if (!login.value.trim() || !password.value) {
    error.value = 'Логин и пароль обязательны'
    return
  }
  loading.value = true
  try {
    await auth.login(login.value.trim().toLowerCase(), password.value)
    if (auth.isPasswordChangeRequired) {
      password.value = ''
      showPasswordChange.value = true
    } else {
      toast.success('Добро пожаловать, ' + (auth.user?.name || ''))
    }
  } catch (e: any) {
    error.value = e?.message || 'Ошибка входа'
  } finally {
    loading.value = false
  }
}
function onPasswordChanged(): void {
  showPasswordChange.value = false
  toast.success('Добро пожаловать, ' + (auth.user?.name || ''))
}

</script>

<template>
  <div style="position:fixed;inset:0;z-index:300;display:flex;align-items:center;justify-content:center;padding:24px;background:#f4f6f5;overflow-y:auto;">
    <div style="background:#fff;border:1px solid var(--border);border-radius:16px;padding:28px 26px;max-width:420px;width:100%;box-shadow:0 16px 40px rgba(15,35,25,.12);">
      <div style="text-align:center;margin-bottom:20px;">
        <img :src="settings.tech.logoUrl || '/images/logo-icon.png'" alt="" style="height:48px;object-fit:contain;" />
        <h2 style="color:var(--green-900);margin-top:10px;font-size:20px;">Вход для сотрудников</h2>
        <p style="color:var(--text-muted);font-size:13px;margin-top:4px;">
          Панель управления товарами и настройками
        </p>
      </div>

      <form @submit.prevent="submit">
        <div class="form-grid" style="grid-template-columns:1fr;gap:12px;">
          <label class="form-field">
            Логин
            <input v-model="login" type="text" autocomplete="username" required />
          </label>
          <label class="form-field">
            Пароль
            <input v-model="password" type="password" autocomplete="current-password" required />
          </label>
        </div>

        <div v-if="error" style="color:#c62828;font-size:13px;margin-top:10px;">
          {{ error }}
        </div>

        <div style="display:flex;gap:10px;justify-content:space-between;margin-top:18px;flex-wrap:wrap;">
          <RouterLink to="/" class="btn-admin-outline">← На сайт</RouterLink>
          <button type="submit" class="btn-admin-primary" :disabled="loading">
            {{ loading ? 'Вход…' : 'Войти' }}
          </button>
        </div>
      </form>

      <ChangePasswordModal :open="showPasswordChange" @close="onPasswordChanged" />
    </div>
  </div>
</template>
