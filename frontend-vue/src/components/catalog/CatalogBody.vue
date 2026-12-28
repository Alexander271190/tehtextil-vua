<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useCatalogStore } from '@/stores/catalog'
import { useSettingsStore } from '@/stores/settings'
import { telHref } from '@/utils/format'
import CategoryList from './CategoryList.vue'
import CatalogFilters from './CatalogFilters.vue'
import ProductCard from '@/components/product/ProductCard.vue'
import { useSeoMeta } from '@/composables/useSeoMeta'  

const catalog = useCatalogStore()
const settings = useSettingsStore()
const route = useRoute()
const router = useRouter()

function syncFromRoute(): void {
  const slug = route.params.slug as string | undefined
  const catQuery = (route.query.cat as string | undefined) || ''

  if (slug) {
    const cat = catalog.categories.find(c => c.slug === slug)
    if (!cat) {
      // 🐛 FIX: невалидный slug → сбросить категорию + почистить URL
      catalog.selectCategory('all')
      router.replace('/katalog')
      return
    }
    catalog.selectCategory(cat.id)
    return
  }
  if (catQuery) {
    const exists = catalog.categories.some(c => c.id === catQuery)
    if (!exists) {
      // 🐛 FIX: невалидный ?cat= → сбросить + почистить URL
      catalog.selectCategory('all')
      router.replace('/katalog')
      return
    }
    catalog.selectCategory(catQuery)
    return
  }
  catalog.selectCategory('all')
}

onMounted(syncFromRoute)
watch(() => route.fullPath, syncFromRoute)

const pageTitle = computed(() => catalog.catalogTitle)
  
useSeoMeta({
  title: computed(() => {
    const c = catalog.currentCategoryObj
    return c
      ? (c.seo_title || `${c.name} — купить оптом | ТехТекстиль`)
      : 'Каталог товаров | ТехТекстиль'
  }),
  description: computed(() => catalog.currentCategoryObj?.seo_description || ''),
  canonical: computed(() => {
    const c = catalog.currentCategoryObj
    return c?.slug
      ? `${location.origin}/katalog/${c.slug}`
      : `${location.origin}/katalog`
  }),
})  
  
const activeCrumb = computed(() => catalog.currentCategory === 'all'
  ? 'Все категории'
  : catalog.currentCategoryObj?.name || '')
const isEmpty = computed(() => catalog.filteredProducts.length === 0)
const phone = computed(() => settings.general.phone || '')
const sidebarCardVisible = computed(() => settings.isVisible('sidebarCard'))

function reset(): void {
  catalog.resetFilters()
  if (router.currentRoute.value.path.startsWith('/katalog')) {
    router.replace('/katalog')
  }
}
</script>

<template>
  <div class="catalog-layout">
    <aside class="sidebar">
      <CategoryList />

      <div v-if="sidebarCardVisible" class="sidebar-card">
        <h4>Нужен подбор по ГОСТ / ТУ?</h4>
        <p>Поможем подобрать плотность и ширину рулона.</p>
        <a :href="telHref(phone)" class="btn-sm-green">📞 {{ phone }}</a>
      </div>
    </aside>

    <section>
      <div class="content-header">
        <div class="breadcrumbs">
          <RouterLink to="/">Главная</RouterLink>
          › <RouterLink to="/katalog">Каталог</RouterLink>
          <span v-if="catalog.currentCategory !== 'all'"> › {{ activeCrumb }}</span>
        </div>

        <div class="content-title-row">
          <h2>{{ pageTitle }}</h2>
          <span style="font-size:13px;color:var(--text-muted);">Цены с НДС</span>
        </div>

        <CatalogFilters />
      </div>

      <div
        v-if="isEmpty"
        style="background:#fff;border:1px solid var(--border);border-radius:12px;padding:34px;text-align:center;color:var(--text-muted);"
      >
        Ничего не найдено
        <div style="margin-top:12px;">
          <button class="btn-card-primary" style="padding:8px 16px;" @click="reset">
            Сбросить фильтры
          </button>
        </div>
      </div>

      <div
        v-else
        class="products-grid"
        :class="{ 'list-view': catalog.view === 'list' }"
      >
        <ProductCard
          v-for="p in catalog.filteredProducts"
          :key="p.id"
          :product="p"
        />
      </div>
    </section>
  </div>
</template>
