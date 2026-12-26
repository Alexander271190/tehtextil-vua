<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useSlidesStore } from '@/stores/content'
import { useSettingsStore } from '@/stores/settings'
import { SLIDE_ARTS } from '@/utils/constants'
import type { Slide } from '@/types/models'

const slidesStore = useSlidesStore()
const settings = useSettingsStore()

const index = ref(0)
let timer: ReturnType<typeof setInterval> | null = null

const slides = computed<Slide[]>(() => slidesStore.activeSlides)
const cfg = computed(() => settings.slider)
const effect = computed(() => cfg.value.effect === 'slide' ? 'slide' : 'fade')
const height = computed(() => Math.max(180, Math.min(650, Number(cfg.value.height) || 320)))

function go(i: number): void {
  const len = slides.value.length
  if (!len) return
  index.value = (i + len) % len
}
function next(): void { go(index.value + 1) }
function prev(): void { go(index.value - 1) }

function startAutoplay(): void {
  stopAutoplay()
  if (cfg.value.autoplay === false || slides.value.length < 2) return
  const ms = Math.max(1500, Number(cfg.value.interval) || 4500)
  timer = setInterval(next, ms)
}
function stopAutoplay(): void {
  if (timer) { clearInterval(timer); timer = null }
}

let touchStartX = 0
function onTouchStart(e: TouchEvent): void {
  touchStartX = e.touches[0].clientX
  stopAutoplay()
}
function onTouchEnd(e: TouchEvent): void {
  const dx = e.changedTouches[0].clientX - touchStartX
  if (Math.abs(dx) > 40) {
    if (dx < 0) next(); else prev()
  }
  startAutoplay()
}

function mediaStyle(s: Slide): Record<string, string> {
  if (s.image) {
    return {
      backgroundImage: `url('${s.image}')`,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    }
  }
  return { background: SLIDE_ARTS[s.art] || SLIDE_ARTS.cottonField }
}

function trackStyle(): Record<string, string> {
  const s: Record<string, string> = { height: height.value + 'px' }
  if (effect.value === 'slide') {
    s.transform = `translateX(-${index.value * 100}%)`
  }
  return s
}

onMounted(() => startAutoplay())
watch(slides, () => {
  if (index.value >= slides.value.length) index.value = 0
  startAutoplay()
})
onBeforeUnmount(stopAutoplay)
</script>

<template>
  <section v-if="slides.length" class="top-slider-wrap">
    <div
      class="top-slider"
      :style="{ height: height + 'px' }"
      @mouseenter="stopAutoplay"
      @mouseleave="startAutoplay"
      @touchstart.passive="onTouchStart"
      @touchend.passive="onTouchEnd"
    >
      <div
        class="slider-track"
        :class="'effect-' + effect"
        :style="trackStyle()"
      >
        <a
          v-for="(s, i) in slides"
          :key="s.id"
          class="slide"
          :class="{ active: i === index }"
          :href="s.link || '#catalog'"
        >
          <div class="slide-media" :style="mediaStyle(s)"></div>
          <div v-if="s.title || s.caption" class="slide-caption">
            <h3 v-if="s.title">{{ s.title }}</h3>
            <p v-if="s.caption">{{ s.caption }}</p>
          </div>
        </a>
      </div>

      <template v-if="cfg.showArrows !== false && slides.length > 1">
        <button class="slider-arrow prev" @click.prevent="prev">‹</button>
        <button class="slider-arrow next" @click.prevent="next">›</button>
      </template>

      <div v-if="cfg.showDots !== false && slides.length > 1" class="slider-dots">
        <button
          v-for="(_, i) in slides"
          :key="i"
          class="slider-dot"
          :class="{ active: i === index }"
          @click.prevent="go(i)"
        ></button>
      </div>
    </div>
  </section>
</template>
