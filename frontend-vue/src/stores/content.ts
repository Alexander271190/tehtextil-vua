// ============================================
// Pinia-stores контента: notices, slides, pages
// Замена глобальных state.notices / state.slides / state.pages из 04-state.js
// ============================================

import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { Notice, Page, Slide } from '@/types/models'

// ============================================
// Плашки (уведомления)
// ============================================

export const useNoticesStore = defineStore('notices', () => {
  const list = ref<Notice[]>([])

  function load(items: Notice[]): void {
    list.value = items || []
  }

  /**
   * Активные плашки для конкретного слота и типа страницы.
   * - учитывает enabled
   * - учитывает starts_at / ends_at
   * - учитывает pages ('all' | 'home' | 'catalog' | 'product' | 'page')
   */
  function forSlot(slot: string, pageType: 'home' | 'catalog' | 'product' | 'page'): Notice[] {
    const now = Date.now()
    return list.value.filter(n => {
      if (!n.enabled) return false
      if (n.slot !== slot) return false
      if (n.starts_at && new Date(n.starts_at).getTime() > now) return false
      if (n.ends_at && new Date(n.ends_at).getTime() < now) return false
      const pages = String(n.pages || 'all').split(',').map(s => s.trim()).filter(Boolean)
      return pages.includes('all') || pages.includes(pageType)
    })
  }

  return { list, load, forSlot }
})

// ============================================
// Слайды (hero-slider на главной)
// ============================================

export const useSlidesStore = defineStore('slides', () => {
  const list = ref<Slide[]>([])

  function load(items: Slide[]): void {
    list.value = items || []
  }

  /** Активные слайды с учётом start_at / end_at. */
  const activeSlides = computed<Slide[]>(() => {
    const now = Date.now()
    return list.value.filter(s => {
      if (s.active === false || s.active === 0) return false
      if (s.start_at && new Date(s.start_at).getTime() > now) return false
      if (s.end_at && new Date(s.end_at).getTime() < now) return false
      return true
    })
  })

  return { list, activeSlides, load }
})

// ============================================
// Страницы (только метаданные для меню/роутинга)
// Полное содержимое грузится через /api/pages/public/:slug
// ============================================

export const usePagesStore = defineStore('pages', () => {
  const list = ref<Array<Pick<Page, 'id' | 'slug' | 'title' | 'sort_order'>>>([])

  function load(items: Array<Pick<Page, 'id' | 'slug' | 'title' | 'sort_order'>>): void {
    list.value = items || []
  }

  /** Найти страницу по slug (для подсветки в меню). */
  function findBySlug(slug: string) {
    return list.value.find(p => p.slug === slug)
  }

  return { list, load, findBySlug }
})
