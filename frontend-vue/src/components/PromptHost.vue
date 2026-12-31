<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { usePromptState, resolvePrompt } from '@/composables/usePrompt'

const state = usePromptState()
const s = computed(() => state.value)
const value = ref('')
const error = ref('')

watch(() => s.value.open, (open) => {
  if (open) {
    value.value = s.value.opts.defaultValue || ''
    error.value = ''
  }
})

function submit(): void {
  const v = value.value.trim()
  if (s.value.opts.required && !v) {
    error.value = 'Поле обязательно'
    return
  }
  if (s.value.opts.validate) {
    const e = s.value.opts.validate(v)
    if (e) { error.value = e; return }
  }
  resolvePrompt(v)
}
</script>

<template>
  <div v-if="s.open" class="admin-modal-overlay open" @click.self="resolvePrompt(null)">
    <div class="admin-modal" style="max-width:440px;">
      <h3 v-if="s.opts.icon || s.opts.title" style="display:flex;align-items:center;gap:8px;">
        <span v-if="s.opts.icon" style="font-size:22px;">{{ s.opts.icon }}</span>
        {{ s.opts.title || 'Введите значение' }}
      </h3>
      <div style="margin:12px 0 10px;font-size:14px;">{{ s.message }}</div>
      <input
        v-model="value"
        class="admin-search"
        :placeholder="s.opts.placeholder || ''"
        style="width:100%;"
        @keyup.enter="submit"
      />
      <div v-if="error" class="form-error">{{ error }}</div>
      <div class="modal-actions">
        <button type="button" class="btn-admin-outline" @click="resolvePrompt(null)">
          {{ s.opts.cancelText || 'Отмена' }}
        </button>
        <button type="button" class="btn-admin-primary" @click="submit">
          {{ s.opts.okText || 'OK' }}
        </button>
      </div>
    </div>
  </div>
</template>
