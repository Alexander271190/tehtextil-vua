<script setup lang="ts">
import { computed, ref } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { toast } from '@/composables/useToast'
import { useAuthStore } from '@/stores/auth'


const emit = defineEmits<{ (e: 'close'): void }>()
const auth = useAuthStore()

const oldPassword = ref('')
const newPassword = ref('')
const repeat = ref('')
const saving = ref(false)
const formError = ref('')
const formErrors = ref<string[]>([])
const settings = useSettingsStore()
const pol = computed(() => settings.passwordPolicy)
const props = defineProps<{ open: boolean; closable?: boolean }>()
  
interface Requirement { label: string; done: boolean }

const requirements = computed<Requirement[]>(() => {
  const p = pol.value
  const pwd = newPassword.value
  if (!p) return []
  const list: Requirement[] = [
    { label: `от ${p.minLength} до ${p.maxLength} символов`,
      done: pwd.length >= p.minLength && pwd.length <= p.maxLength },
    { label: 'без пробелов', done: !p.forbidSpaces || !/\s/.test(pwd) },
    { label: 'строчные буквы', done: !p.requireLower || /[a-zа-яё]/.test(pwd) },
    { label: 'заглавные буквы', done: !p.requireUpper || /[A-ZА-ЯЁ]/.test(pwd) },
    { label: 'цифры', done: !p.requireDigit || /\d/.test(pwd) },
    { label: 'спецсимволы', done: !p.requireSpecial || /[^\p{L}\p{N}\s]/u.test(pwd) },
  ]
  return list.filter(r => p.forbidSpaces || r.label !== 'без пробелов')
})

const allMet = computed(() => requirements.value.every(r => r.done))

function reset(): void {
  oldPassword.value = ''
  newPassword.value = ''
  repeat.value = ''
  formError.value = ''
  formErrors.value = []
}

function close(): void {
  if (props.closable === false) return
  reset()
  emit('close')
}

async function save(): Promise<void> {
  formError.value = ''
  formErrors.value = []
  if (!oldPassword.value || !newPassword.value) { formError.value = 'Заполните оба поля'; return }
  if (newPassword.value !== repeat.value) { formError.value = 'Пароли не совпадают'; return }
  if (!allMet.value) { formError.value = 'Пароль не соответствует требованиям'; return }
  saving.value = true
  try {
    await auth.changePassword(oldPassword.value, newPassword.value)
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
      v-if="props.closable !== false"
      @click="close"
      style="position:absolute;top:12px;right:12px;width:32px;height:32px;border-radius:50%;border:1px solid var(--border);background:#fff;font-size:18px;color:var(--text-muted);cursor:pointer;"
   >×</button>

      <h3>Смена пароля</h3>

      <form @submit.prevent="save">
        <div class="form-grid">
          <label class="form-field full">Текущий пароль
           <input v-model="oldPassword" type="password" autocomplete="current-password" />
          </label>
          <label class="form-field">Новый пароль
            <input v-model="newPassword" type="password" autocomplete="new-password" />
         <span v-if="requirements.length" class="sec-desc" style="display:flex;flex-direction:column;gap:2px;">
           <span v-for="(r, i) in requirements" :key="i"
                :style="r.done ? 'color:var(--green-700,green)' : ''">
            {{ r.done ? '✓' : '•' }} {{ r.label }}
         </span>
      </span>


          </label>
          <label class="form-field">Повторите новый пароль
            <input v-model="repeat" type="password" autocomplete="new-password" />
          </label>
        </div>

        <div v-if="formError" class="form-error">
          {{ formError }}
          <ul v-if="formErrors.length" style="margin:4px 0 0;padding-left:18px;">
            <li v-for="(err, i) in formErrors" :key="i">{{ err }}</li>
          </ul>
        </div>

        <div class="modal-actions">
          <button v-if="props.closable !== false" type="button" class="btn-admin-outline" @click="close">Отмена</button>
          <button type="submit" class="btn-admin-primary" :disabled="saving || !allMet">
            {{ saving ? 'Сохранение…' : 'Сохранить' }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>
