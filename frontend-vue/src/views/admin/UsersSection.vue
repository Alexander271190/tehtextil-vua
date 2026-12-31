<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { usersApi } from '@/api/users'
import { rolesApi } from '@/api/roles'
import { toast } from '@/composables/useToast'
import type { Role, User } from '@/types/models'
import { formatDate } from '@/utils/format'
import { authApi } from '@/api/auth'
import type { PasswordPolicy } from '@/types/models'
import { useAuthStore } from '@/stores/auth'
import { showConfirm } from '@/composables/useConfirm'  
  
const items = ref<User[]>([])
const roles = ref<Role[]>([])
const modalOpen = ref(false)
const editing = ref<User | null>(null)
const form = ref<Record<string, any>>({})
const saving = ref(false)
const formError = ref('')
const formErrors = ref<string[]>([])
const policy = ref<PasswordPolicy | null>(null)
const auth = useAuthStore()
onMounted(async () => {
  try { policy.value = (await authApi.getPasswordPolicy()) as unknown as PasswordPolicy }
  catch { /* подсказка просто не появится */ }
})

// === История действий ===
const auditOpen = ref(false)
const auditUser = ref<User | null>(null)
const auditItems = ref<any[]>([])
const auditLoading = ref(false)  
const tempPassword = ref<string | null>(null)

async function refresh(): Promise<void> {
  try {
    const [u, r] = await Promise.all([usersApi.list(), rolesApi.list()])
    items.value = u
    roles.value = r
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}
onMounted(refresh)

function openCreate(): void {
  editing.value = null
  formError.value = ''
  formErrors.value = []
  tempPassword.value = null
  form.value = {
    login: '', name: '', password: '',
    role: 'admin', active: true,
  }
  modalOpen.value = true
}


function openEdit(u: User): void {
  editing.value = u
  formError.value = ''
  formErrors.value = []
  tempPassword.value = null
  form.value = {
    login: u.login, name: u.name, password: '',
    role: u.role, active: !!u.active,
  }
  modalOpen.value = true
}


async function save(): Promise<void> {
  formError.value = ''
  if (!form.value.name?.trim()) { formError.value = 'Имя обязательно'; return }
  if (!editing.value && !form.value.login?.trim()) {
    formError.value = 'Логин обязателен'; return
  }
  saving.value = true
  try {
    const data: any = {
      name: form.value.name.trim(),
      role: form.value.role,
      active: !!form.value.active,
    }
    if (form.value.password) data.password = form.value.password
    if (editing.value) {
      await usersApi.update(editing.value.id, data)
    } else {
      data.login = form.value.login.trim().toLowerCase()
      const created = await usersApi.create(data) as { id: number; tempPassword?: string }
      if (created?.tempPassword) {
        tempPassword.value = created.tempPassword
        toast.success('Пользователь создан — временный пароль в окне ниже', 15000)
      }
    }

    modalOpen.value = false
    await refresh()
    if (!tempPassword.value) toast.success('Сохранено')
   } catch (e: any) {
    if (Array.isArray(e?.errors) && e.errors.length) {
      formError.value = e?.message || 'Пароль не соответствует требованиям'
      formErrors.value = e.errors
    } else {
      formError.value = e?.message || 'Ошибка'
    }
  }

  finally { saving.value = false }
}

async function remove(u: User): Promise<void> {
  const ok = await showConfirm(`Удалить пользователя «${u.login}»?`, {
  icon: '🗑️', title: 'Удаление пользователя', okClass: 'btn-admin-danger', okText: 'Удалить',
})
if (!ok) return
  try {
    await usersApi.delete(u.id)
    await refresh()
    toast.success('Удалено')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

async function forceLogout(u: User): Promise<void> {
  const ok = await showConfirm(`Принудительно разлогинить «${u.login}»?`, {
  icon: '🚪', title: 'Принудительный выход', okClass: 'btn-admin-primary', okText: 'Разлогинить',
})
if (!ok) return
  try {
    await usersApi.forceLogout(u.id)
    toast.success('Все сессии сброшены')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

async function resetPassword(u: User): Promise<void> {
  const ok = await showConfirm(`Сбросить пароль «${u.login}»? Пользователю будет выдан временный пароль.`, {
  icon: '🔑', title: 'Сброс пароля', okClass: 'btn-admin-primary', okText: 'Сбросить',
})
if (!ok) return
  try {
    const r = await usersApi.resetPassword(u.id) as { tempPassword: string }
    tempPassword.value = r.tempPassword
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}
  

async function openAudit(u: User): Promise<void> {
  auditUser.value = u
  auditOpen.value = true
  auditLoading.value = true
  auditItems.value = []
  try {
    auditItems.value = await usersApi.audit(u.id, 100)
  } catch (e: any) {
    toast.error(e?.message || 'Ошибка загрузки истории')
  } finally {
    auditLoading.value = false
  }
}

function closeAudit(): void {
  auditOpen.value = false
  auditUser.value = null
  auditItems.value = []
} 

async function copyTempPassword(): Promise<void> {
  if (!tempPassword.value) return
  try {
    await navigator.clipboard.writeText(tempPassword.value)
    toast.success('Пароль скопирован')
  } catch { toast.error('Не удалось скопировать') }
}
async function impersonate(u: User): Promise<void> {
  const ok = await showConfirm(`Войти от имени «${u.login}»? Ваши действия запишутся в историю этого пользователя.`, {
  icon: '👁', title: 'Вход от имени пользователя', okClass: 'btn-admin-primary', okText: 'Войти',
})
if (!ok) return
  try {
    await auth.impersonate(u.id)
    window.location.href = '/admin'
  } catch (e: any) { toast.error(e?.message || 'Ошибка имперсонации') }
}
 
</script>

<template>
  <div>
    <div class="admin-toolbar">
      <div>
        <h2>Пользователи</h2>
        <div class="sec-desc">Создание администраторов и суперадминов.</div>
      </div>
      <button class="btn-admin-primary" @click="openCreate">+ Добавить</button>
    </div>

    <div class="admin-card" style="padding:0;overflow-x:auto;">
      <table class="admin-table">
        <thead>
          <tr><th>Логин</th><th>Имя</th><th>Роль</th><th>Статус</th><th>Действия</th></tr>
        </thead>
        <tbody>
          <tr v-for="u in items" :key="u.id">
            <td><strong>{{ u.login }}</strong></td>
            <td>{{ u.name }}</td>
            <td>
              <span v-if="u.role === 'superadmin'" class="tag-badge tag-green">Суперадмин</span>
              <span v-else class="tag-badge tag-amber">Администратор</span>
            </td>
            <td>
              <span v-if="u.active" class="tag-badge tag-green">Активен</span>
              <span v-else class="tag-badge tag-gray">Отключён</span>
           </td>
             <td style="white-space:nowrap;">
             <button class="btn-admin-outline" @click="openEdit(u)">Изменить</button>
             <button class="btn-admin-outline" @click="openAudit(u)" title="История действий">📜</button>
           <button
             v-if="auth.isSuperadmin && u.role !== 'superadmin' && u.id !== auth.user?.id"
             class="btn-admin-outline"
             title="Войти от имени этого пользователя"
             @click="impersonate(u)"
             >👁</button>
          <button class="btn-admin-outline" @click="forceLogout(u)">Разлогинить</button>
          <button class="btn-admin-outline" @click="resetPassword(u)">Сбросить пароль</button>
          <button class="btn-admin-danger" @click="remove(u)">Удалить</button>
          </td>
        </tr>
        </tbody>
      </table>
    </div>

    <div v-if="modalOpen" class="admin-modal-overlay open" @click.self="modalOpen = false">
      <div class="admin-modal">
        <button
          @click="modalOpen = false"
          style="position:absolute;top:12px;right:12px;width:32px;height:32px;border-radius:50%;border:1px solid var(--border);background:#fff;font-size:18px;color:var(--text-muted);cursor:pointer;"
        >×</button>
        <h3>{{ editing ? 'Редактирование' : 'Новый пользователь' }}</h3>

        <form @submit.prevent="save">
          <div class="form-grid">
            <label class="form-field">Логин *
              <input v-model="form.login" type="text" :disabled="!!editing" required />
            </label>
            <label class="form-field">Имя *
              <input v-model="form.name" type="text" required />
            </label>
            <label class="form-field">
              Пароль {{ editing ? '(пусто — без изменений)' : '(пусто — сгенерируем временный)' }}
              <input v-model="form.password" type="text" :placeholder="editing ? 'Без изменений' : 'Пароль или пусто'" />
              <span v-if="policy && !editing" class="sec-desc">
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

            <label class="form-field">Роль
              <select v-model="form.role">
                <option v-for="r in roles" :key="r.slug" :value="r.slug">{{ r.name }}</option>
              </select>
            </label>
            <label class="form-field full" style="flex-direction:row;align-items:center;gap:8px;color:var(--text-main);">
              <input type="checkbox" v-model="form.active" style="accent-color:var(--green-700);width:16px;height:16px;" />
              Активен
            </label>
          </div>

          <div v-if="formError" class="form-error">
            {{ formError }}
            <ul v-if="formErrors.length" style="margin:4px 0 0;padding-left:18px;">
              <li v-for="(err, i) in formErrors" :key="i">{{ err }}</li>
            </ul>
          </div>


          <div class="modal-actions">
            <button type="button" class="btn-admin-outline" @click="modalOpen = false">Отмена</button>
            <button type="submit" class="btn-admin-primary" :disabled="saving">
              {{ saving ? 'Сохранение…' : 'Сохранить' }}
            </button>
          </div>
        </form>
      </div>
    </div>
    
        <!-- Модалка истории действий -->
    <div v-if="auditOpen" class="admin-modal-overlay open" @click.self="closeAudit">
      <div class="admin-modal" style="max-width:900px;">
        <button
          @click="closeAudit"
          style="position:absolute;top:12px;right:12px;width:32px;height:32px;border-radius:50%;border:1px solid var(--border);background:#fff;font-size:18px;color:var(--text-muted);cursor:pointer;"
        >×</button>
        <h3>История действий: {{ auditUser?.login }} ({{ auditUser?.name }})</h3>
        <div class="modal-sub">Последние 100 записей</div>

        <div v-if="auditLoading" style="text-align:center;padding:24px;color:var(--text-muted);">Загрузка…</div>

        <div v-else-if="!auditItems.length" style="text-align:center;padding:24px;color:var(--text-muted);">
          Нет записей
        </div>

        <div v-else style="max-height:60vh;overflow-y:auto;">
          <table class="admin-table">
            <thead>
              <tr>
                <th style="width:160px;">Время</th>
                <th>Действие</th>
                <th>Детали</th>
                <th style="width:130px;">IP</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="l in auditItems" :key="l.id">
                <td style="white-space:nowrap;">{{ formatDate(l.created_at) }}</td>
                <td><strong>{{ l.action }}</strong></td>
                <td>{{ l.details }}</td>
                <td style="font-family:monospace;font-size:12px;">{{ l.ip || '—' }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <div class="modal-actions">
          <button class="btn-admin-primary" @click="closeAudit">Закрыть</button>
        </div>
      </div>
    </div>

    <!-- Модалка временного пароля -->
    <div v-if="tempPassword" class="admin-modal-overlay open" @click.self="tempPassword = null">
      <div class="admin-modal" style="max-width:440px;">
        <h3>Временный пароль</h3>
        <p class="sec-desc" style="margin-bottom:12px;">
          Передайте его сотруднику. При первом входе система потребует сменить пароль.
        </p>
        <div style="display:flex;gap:8px;align-items:center;">
          <code style="flex:1;padding:10px 12px;border:1px solid var(--border);border-radius:8px;font-size:16px;letter-spacing:1px;user-select:all;">{{ tempPassword }}</code>
          <button class="btn-admin-outline" @click="copyTempPassword">Копировать</button>
        </div>
        <div class="modal-actions">
          <button class="btn-admin-primary" @click="tempPassword = null">Готово</button>
        </div>
      </div>
    </div>
  </div>
</template>
