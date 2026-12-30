<template>
  <div class="errors-section">
    <div class="filters">
      <select v-model="level">
        <option value="all">Все уровни</option>
        <option value="error">Ошибка</option>
        <option value="warn">Предупреждение</option>
      </select>
      <input v-model="search" placeholder="Поиск: текст, URL, пользователь" @keyup.enter="load" />
      <input v-model="from" type="date" title="С даты" />
      <input v-model="to" type="date" title="По дату" />
      <button class="btn" @click="load">Применить</button>
      <button v-if="isSuper" class="btn btn-danger" @click="clearAll">Очистить журнал</button>
    </div>

    <div v-if="loading" class="muted">Загрузка…</div>
    <div v-else-if="!rows.length" class="muted">Записей нет — журнал пуст.</div>

    <table v-else class="table">
      <thead>
        <tr>
          <th>Время</th><th>Уровень</th><th>Сообщение</th><th>Пользователь</th>
          <th>Запрос</th><th></th>
        </tr>
      </thead>
      <tbody>
        <template v-for="row in rows" :key="row.id">
          <tr>
            <td class="nowrap">{{ fmt(row.created_at) }}</td>
            <td><span :class="['badge', row.level]">{{ row.level === 'error' ? 'Ошибка' : 'Предупреждение' }}</span></td>
            <td class="msg">{{ row.message }}</td>
            <td>{{ row.user_name || '—' }}</td>
            <td class="mono small">{{ row.method }} {{ row.url }} <span v-if="row.status_code">→ {{ row.status_code }}</span></td>
            <td>
              <button v-if="row.stack || row.ip" class="btn btn-sm" @click="toggle(row.id)">
                {{ expanded.has(row.id) ? 'Скрыть' : 'Подробнее' }}
              </button>
            </td>
          </tr>
          <tr v-if="expanded.has(row.id)">
            <td colspan="6" class="detail">
              <div v-if="row.ip" class="small">IP: {{ row.ip }}</div>
              <pre v-if="row.stack" class="stack">{{ row.stack }}</pre>
            </td>
          </tr>
        </template>
      </tbody>
    </table>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref, computed } from 'vue'
import { logApi, type ErrorLogRow } from '../api/log'
import { useAuthStore } from '../stores/auth'

const rows = ref<ErrorLogRow[]>([])
const loading = ref(false)
const level = ref('all')
const search = ref('')
const from = ref('')
const to = ref('')
const expanded = ref(new Set<number>())

const isSuper = computed(() => useAuthStore().user?.role === 'superadmin')

function fmt(v: string): string {
  return new Date(v).toLocaleString('ru-RU')
}

function toggle(id: number) {
  const s = new Set(expanded.value)
  if (s.has(id)) s.delete(id)
  else s.add(id)
  expanded.value = s
}

async function load() {
  loading.value = true
  try {
    rows.value = (await logApi.getErrors({
      level: level.value,
      search: search.value || undefined,
      from: from.value || undefined,
      to: to.value || undefined,
      limit: 200,
    })).errors ?? []
    expanded.value = new Set()
  } finally {
    loading.value = false
  }
}

async function clearAll() {
  if (!confirm('Удалить все записи журнала ошибок?')) return
  await logApi.clearErrors()
  await load()
}

onMounted(load)
</script>

<style scoped>
.errors-section .filters {
  display: flex;
  gap: 8px;
  margin-bottom: 12px;
  flex-wrap: wrap;
  align-items: center;
}
.msg { max-width: 420px; }
.nowrap { white-space: nowrap; }
.mono { font-family: monospace; }
.small { font-size: 12px; color: #888; }
.muted { color: #888; padding: 16px 0; }
.badge {
  padding: 2px 8px;
  border-radius: 10px;
  font-size: 12px;
  white-space: nowrap;
}
.badge.error { background: #fdecea; color: #b71c1c; }
.badge.warn { background: #fff8e1; color: #8a6d1a; }
.stack {
  white-space: pre-wrap;
  max-height: 300px;
  overflow: auto;
  background: #f6f6f6;
  padding: 8px;
  border-radius: 6px;
  font-size: 12px;
  margin: 4px 0 0;
}
.detail { padding: 8px; }
.btn-sm { padding: 2px 8px; font-size: 12px; }
.btn-danger { background: #b71c1c; color: #fff; }
</style>
