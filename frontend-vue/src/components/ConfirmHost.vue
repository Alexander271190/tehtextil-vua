<script setup lang="ts">
import { computed } from 'vue'
import { useConfirmState, resolveConfirm } from '@/composables/useConfirm'

const state = useConfirmState()
const s = computed(() => state.value)
const okClass = computed(() => s.value.opts.okClass || 'btn-admin-primary')
</script>

<template>
  <div v-if="s.open" class="admin-modal-overlay open" @click.self="resolveConfirm(false)">
    <div class="admin-modal" style="max-width:440px;">
      <h3 v-if="s.opts.icon || s.opts.title" style="display:flex;align-items:center;gap:8px;">
        <span v-if="s.opts.icon" style="font-size:22px;">{{ s.opts.icon }}</span>
        {{ s.opts.title || 'Подтвердите действие' }}
      </h3>
      <div style="margin:12px 0 16px;font-size:14px;line-height:1.5;">{{ s.message }}</div>
      <div class="modal-actions">
        <button type="button" class="btn-admin-outline" @click="resolveConfirm(false)">
          {{ s.opts.cancelText || 'Отмена' }}
        </button>
        <button type="button" :class="okClass" @click="resolveConfirm(true)">
          {{ s.opts.okText || 'OK' }}
        </button>
      </div>
    </div>
  </div>
</template>
