<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { authApi, type PasswordPolicy } from '@/api/auth'
import { toast } from '@/composables/useToast'

const props = defineProps<{ open: boolean }>()
const emit = defineEmits<{ (e: 'close'): void }>()

const oldPassword = ref('')
const newPassword = ref('')
const repeat = ref('')
const saving = ref(false)
const formError = ref('')
const formErrors = ref<string[]>([])
const policy = ref<PasswordPolicy | null>(null)

onMounted(async () => {
  try { policy.value = (await authApi.getPasswordPolicy()) as unknown as PasswordPolicy }
  catch { /* подсказка просто не появится */ }
})

function reset(): void {
  oldPassword.value = ''
  newPassword.value = ''
  repeat.value = ''
  formError.value = ''
  formErrors.value = []
}

function close(): void {
  reset()
  emit('close')
}

async function save(): Promise<void> {
  formError.value = ''
  formErrors.value = []
  if (!oldPassword.value || !newPassword.value) { formError.value = 'Заполните оба поля'; return }
  if (newPassword.value !== repeat.value) { formError.value = 'Пароли не совпадают'; return }
  saving.value = true
  try {
    await authApi.changePassword(oldPassword.value, newPassword.value)
    reset()
    emit('close')
    toast.success('Пароль изменён')
  } catch (e: any) {
    if (Array.isArray(e?.errors) && e.errors.length) {
      formError.value = e?.message || 'Пароль не соответствует требованиям'
      formErrors.value = e.errors
    } else {
      formError.value = e?.message || 'Ошибка'
    }
  } finally { saving.value = false }
}
</script>

<template>
  <div v-if="open" class="admin-modal-overlay open" @click.self="close">
    <div class="admin-modal">
      <button
        @click="close"
        style="position:absolute;top:12px;right:12px;width:32px;height:32px;border-radius:50%;border:1px solid var(--border);background:#fff;font-size:18px;color:var(--text-muted);cursor:pointer;"
      >×</button>
      <h3>Смена пароля</h3>

      <form @submit.prevent="save">
        <div class="form-grid">
          <label class="form-field full">Текущий пароль
            <input v-model="oldPassword" type="text" />
          </label>
          <label class="form-field">Новый пароль
            <input v-model="newPassword" type="text" />
            <span v-if="policy" class="sec-desc">
              От {{ policy.minLength }} до {{ policy.maxLength }} символов,
              {{ [
                policy.requireLower ? 'строчные' : null,
                policy.requireUpper ? 'заглавные' : null,
                policy.requireDigit ? 'цифры' : null,
                policy.requireSpecial ? 'спецсимволы' : null,
                policy.forbidSpaces ? 'без пробелов' : null,
              ].filter(Boolean).join(', ') }}
            </span>
          </label>
          <label class="form-field">Повторите новый пароль
            <input v-model="repeat" type="text" />
          </label>
        </div>

        <div v-if="formError" class="form-error">
          {{ formError }}
          <ul v-if="formErrors.length" style="margin:4px 0 0;padding-left:18px;">
            <li v-for="(err, i) in formErrors" :key="i">{{ err }}</li>
          </ul>
        </div>

        <div class="modal-actions">
          <button type="button" class="btn-admin-outline" @click="close">Отмена</button>
          <button type="submit" class="btn-admin-primary" :disabled="saving">
            {{ saving ? 'Сохранение…' : 'Сохранить' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
