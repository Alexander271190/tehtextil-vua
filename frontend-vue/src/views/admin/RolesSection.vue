<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { rolesApi } from '@/api/roles'
import { toast } from '@/composables/useToast'
import type { Permission, Role } from '@/types/models'
import { showConfirm } from '@/composables/useConfirm'  

const roles = ref<Role[]>([])
const perms = ref<Permission[]>([])
const modalOpen = ref(false)
const editing = ref<Role | null>(null)
const form = ref({ slug: '', name: '' })
const saving = ref(false)
const formError = ref('')

async function refresh(): Promise<void> {
  try {
    const [r, p] = await Promise.all([rolesApi.list(), rolesApi.permissions()])
    roles.value = r
    perms.value = p
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}
onMounted(refresh)

function groups(): Record<string, Permission[]> {
  const g: Record<string, Permission[]> = {}
  for (const p of perms.value) {
    (g[p.group_name] = g[p.group_name] || []).push(p)
  }
  return g
}

async function togglePerm(roleId: number, key: string, value: boolean): Promise<void> {
  const r = roles.value.find(x => x.id === roleId)
  if (!r) return
  const current = new Set(r.permissions || [])
  if (value) current.add(key); else current.delete(key)
  try {
    await rolesApi.setPermissions(roleId, [...current])
    r.permissions = [...current]
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}

function openCreate(): void {
  editing.value = null
  formError.value = ''
  form.value = { slug: '', name: '' }
  modalOpen.value = true
}

function openEdit(r: Role): void {
  editing.value = r
  formError.value = ''
  form.value = { slug: r.slug, name: r.name }
  modalOpen.value = true
}

async function save(): Promise<void> {
  formError.value = ''
  if (!form.value.name?.trim()) { formError.value = 'Название обязательно'; return }
  saving.value = true
  try {
    if (editing.value) {
      await rolesApi.update(editing.value.id, { name: form.value.name.trim() })
    } else {
      if (!form.value.slug?.trim()) { formError.value = 'Slug обязателен'; return }
      await rolesApi.create({ slug: form.value.slug.trim().toLowerCase(), name: form.value.name.trim() })
    }
    modalOpen.value = false
    await refresh()
    toast.success('Сохранено')
  } catch (e: any) { formError.value = e?.message || 'Ошибка' }
  finally { saving.value = false }
}

async function remove(r: Role): Promise<void> {
  const ok = await showConfirm(`Удалить роль «${r.name}»?`, {
  icon: '🗑️', title: 'Удаление роли', okClass: 'btn-admin-danger', okText: 'Удалить',
})
if (!ok) return
  try {
    await rolesApi.delete(r.id)
    await refresh()
    toast.success('Удалено')
  } catch (e: any) { toast.error(e?.message || 'Ошибка') }
}
</script>

<template>
  <div>
    <div class="admin-toolbar">
      <div>
        <h2>Роли и права</h2>
        <div class="sec-desc">Права действуют на администраторов. Суперадмин имеет полный доступ.</div>
      </div>
      <button class="btn-admin-primary" @click="openCreate">+ Новая роль</button>
    </div>

    <div v-for="r in roles" :key="r.id" class="admin-card">
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
        <div>
          <strong>{{ r.name }}</strong>
          <span class="tag-badge tag-gray" style="margin-left:6px;">{{ r.slug }}</span>
          <span v-if="r.is_system" class="tag-badge tag-green" style="margin-left:6px;">системная</span>
        </div>
        <div style="display:flex;gap:6px;">
          <button v-if="r.slug !== 'superadmin'" class="btn-admin-outline" @click="openEdit(r)">Переименовать</button>
          <button v-if="!r.is_system" class="btn-admin-danger" @click="remove(r)">Удалить</button>
        </div>
      </div>

      <div v-if="r.slug === 'superadmin'" class="form-hint" style="margin-top:10px;">
        Полный доступ ко всем разделам.
      </div>

      <div v-else class="role-perms-grid">
        <div v-for="(list, group) in groups()" :key="group" class="role-perm-group">
          <div class="role-perm-title">{{ group }}</div>
          <label v-for="p in list" :key="p.perm_key">
            <input
              type="checkbox"
              :checked="(r.permissions || []).includes(p.perm_key)"
              @change="togglePerm(r.id, p.perm_key, ($event.target as HTMLInputElement).checked)"
            />
            {{ p.label }}
          </label>
        </div>
      </div>
    </div>

    <div v-if="modalOpen" class="admin-modal-overlay open" @click.self="modalOpen = false">
      <div class="admin-modal">
        <button
          @click="modalOpen = false"
          style="position:absolute;top:12px;right:12px;width:32px;height:32px;border-radius:50%;border:1px solid var(--border);background:#fff;font-size:18px;color:var(--text-muted);cursor:pointer;"
        >×</button>
        <h3>{{ editing ? 'Переименование' : 'Новая роль' }}</h3>

        <form @submit.prevent="save">
          <div class="form-grid">
            <label v-if="!editing" class="form-field">Slug (латиницей)
              <input v-model="form.slug" type="text" required />
            </label>
            <label class="form-field">Название
              <input v-model="form.name" type="text" required />
            </label>
          </div>

          <div v-if="formError" class="form-error">{{ formError }}</div>

          <div class="modal-actions">
            <button type="button" class="btn-admin-outline" @click="modalOpen = false">Отмена</button>
            <button type="submit" class="btn-admin-primary" :disabled="saving">
              {{ saving ? 'Сохранение…' : 'Сохранить' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>
