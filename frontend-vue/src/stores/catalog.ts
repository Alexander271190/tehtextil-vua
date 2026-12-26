// ============================================
// Pinia-store каталога
// Замена глобальных state.products / state.categories / фильтров из 08-catalog.js
// ============================================

import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { Category, Product } from '@/types/models'

export type SortKey = 'default' | 'price-asc' | 'price-desc' | 'name'

export const useCatalogStore = defineStore('catalog', () => {
  // --- State ---
  const products = ref<Product[]>([])
  const categories = ref<Category[]>([])

  // Фильтры
  const currentCategory = ref<string>('all')
  const searchQuery = ref<string>('')
  const inStockOnly = ref<boolean>(false)
  const hideRequestOnly = ref<boolean>(false)
  const sortBy = ref<SortKey>('default')
  const view = ref<'grid' | 'list'>('grid')

  // --- Getters ---

  /**
   * Товары, прошедшие все фильтры и сортировку.
   * Используется в CatalogView и HomeView (для recommended).
   */
  const filteredProducts = computed<Product[]>(() => {
    const q = searchQuery.value.trim().toLowerCase()
    const catId = currentCategory.value
    let list = products.value.filter(p => {
      if (catId !== 'all' && p.category_id !== catId) return false
      if (inStockOnly.value && !p.in_stock) return false
      if (hideRequestOnly.value && !hasPrice(p)) return false
      if (q) {
        const hay = (
          p.title + ' ' +
          catNameOf(p.category_id) + ' ' +
          (p.specs || []).join(' ')
        ).toLowerCase()
        if (!hay.includes(q)) return false
      }
      return true
    })

    // Сортировка
    const sort = sortBy.value
    if (sort === 'price-asc') {
      list = [...list].sort((a, b) => priceOr(a, Infinity) - priceOr(b, Infinity))
    } else if (sort === 'price-desc') {
      list = [...list].sort((a, b) => priceOr(b, -Infinity) - priceOr(a, -Infinity))
    } else if (sort === 'name') {
      list = [...list].sort((a, b) => a.title.localeCompare(b.title, 'ru'))
    }
    return list
  })

  /** Количество товаров в каждой категории (включая "all"). */
  const categoryCounts = computed<Record<string, number>>(() => {
    const counts: Record<string, number> = { all: products.value.length }
    for (const c of categories.value) {
      counts[c.id] = 0
    }
    for (const p of products.value) {
      counts[p.category_id] = (counts[p.category_id] || 0) + 1
    }
    return counts
  })

  /** Текущая категория как объект (или null для "all"). */
  const currentCategoryObj = computed<Category | null>(() => {
    if (currentCategory.value === 'all') return null
    return categories.value.find(c => c.id === currentCategory.value) || null
  })

  /** Заголовок каталога: "Каталог товаров" или название категории. */
  const catalogTitle = computed<string>(() => {
    const c = currentCategoryObj.value
    return c ? c.name : 'Каталог товаров'
  })

  /** Товары, отмеченные recommended (для главной). */
  const recommendedProducts = computed<Product[]>(() => {
    return products.value.filter(p => p.recommended)
  })

  // --- Actions ---

  /** Загрузить данные из bootstrap-ответа (вызывается в App.vue после fetch). */
  function load(prods: Product[], cats: Category[]): void {
    products.value = prods
    categories.value = cats
  }

  /** Сменить категорию. */
  function selectCategory(id: string): void {
    currentCategory.value = id
  }

  /** Сбросить все фильтры. */
  function resetFilters(): void {
    currentCategory.value = 'all'
    searchQuery.value = ''
    inStockOnly.value = false
    hideRequestOnly.value = false
    sortBy.value = 'default'
  }

  /** Переключить вид (сетка/список). */
  function setView(v: 'grid' | 'list'): void {
    view.value = v
  }

  /** Найти товар по id. */
  function findById(id: string): Product | undefined {
    return products.value.find(p => p.id === id)
  }

  /** Найти товар по slug. */
  function findBySlug(slug: string): Product | undefined {
    return products.value.find(p => p.slug === slug)
  }

  /** Найти категорию по id. */
  function categoryName(id: string): string {
    return catNameOf(id)
  }

  // --- Внутренние хелперы ---

  function catNameOf(id: string): string {
    const c = categories.value.find(x => x.id === id)
    return c ? c.name : 'Без категории'
  }

  function hasPrice(p: { price: number | string | null | undefined }): boolean {
    if (p.price === null || p.price === undefined || p.price === '') return false
    return !isNaN(Number(p.price))
  }

  function priceOr(p: { price: number | string | null | undefined }, fallback: number): number {
    return hasPrice(p) ? Number(p.price) : fallback
  }

  return {
    // state
    products,
    categories,
    currentCategory,
    searchQuery,
    inStockOnly,
    hideRequestOnly,
    sortBy,
    view,
    // getters
    filteredProducts,
    categoryCounts,
    currentCategoryObj,
    catalogTitle,
    recommendedProducts,
    // actions
    load,
    selectCategory,
    resetFilters,
    setView,
    findById,
    findBySlug,
    categoryName,
  }
})
