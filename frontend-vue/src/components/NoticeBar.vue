<script setup lang="ts">
import { computed } from 'vue'
import { useRoute } from 'vue-router'
import { useNoticesStore } from '@/stores/content'
import type { Notice } from '@/types/models'

const props = defineProps<{ slot: string }>()

const route = useRoute()
const noticesStore = useNoticesStore()

const pageType = computed<string>(() => (route.meta.pageType as string) || 'home')
const items = computed<Notice[]>(() => noticesStore.forSlot(props.slot, pageType.value as any))

function styleFor(n: Notice): Record<string, string> {
  const s: Record<string, string> = {}
  s.background = n.bg_color || '#fff8e6'
  s.color = n.text_color || '#6b4e00'
  if (n.border_color) s.borderBottom = `1px solid ${n.border_color}`
  if (n.font_weight) s.fontWeight = n.font_weight
  if (n.font_size) s.fontSize = `${Number(n.font_size) || 13}px`
  return s
}
</script>

<template>
  <div v-if="items.length" class="notices">
    <div
      v-for="n in items"
      :key="n.id"
      class="notice"
      :style="styleFor(n)"
    >
      <div class="notice-inner">
        <div class="notice-text">
          <strong v-if="n.title">{{ n.title }}</strong>
          {{ n.title ? ' ' : '' }}{{ n.text }}
          <a v-if="n.link_text && n.link_url" :href="n.link_url" style="margin-left:6px;">
            {{ n.link_text }}
          </a>
        </div>
        <div v-if="n.right_text" class="notice-right">{{ n.right_text }}</div>
      </div>
    </div>
  </div>
</template>
