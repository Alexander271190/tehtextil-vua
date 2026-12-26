<script setup lang="ts">
import { computed, onMounted, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useCatalogStore } from '@/stores/catalog'
import { useSettingsStore } from '@/stores/settings'
import { telHref } from '@/utils/format'
import CategoryList from '@/components/catalog/CategoryList.vue'
import CatalogFilters from '@/components/catalog/CatalogFilters.vue'
import ProductCard from '@/components/product/ProductCard.vue'

const catalog = useCatalogStore()
const settings = useSettingsStore()
const route = useRoute()
const router = useRouter()

/**
 * Синхронизация URL → store.
 * Приоритет: параметр :slug (путь) → query.cat (id категории) → «all».
 */
function syncFromRoute(): void {
  const slug = route.params.slug as string | undefined
  const catQuery = (route.query.cat as string | undefined) || ''

  if (slug) {
    // /katalog/brezent — ищем категорию по slug
    const cat = catalog.categories.find(c => c.slug === slug)
    catalog.selectCategory(cat ? cat.id : 'all')
    return
  }
  if (catQuery) {
    // /katalog?cat=brezent — по id
    const exists = catalog.categories.some(c => c.id === catQuery)
    catalog.selectCategory(exists ? catQuery : 'all')
    return
  }
  catalog.selectCategory('all')
}

onMounted(syncFromRoute)
watch(() => route.fullPath, syncFromRoute)

const pageTitle = computed(() => catalog.catalogTitle)
const activeCrumb = computed(() => catalog.currentCategory === 'all'
  ? 'Все категории'
  : catalog.currentCategoryObj?.name || '')

const isEmpty = computed(() => catalog.filteredProducts.length === 0)
const phone = computed(() => settings.general.phone || '')
const sidebarCardVisible = computed(() => settings.isVisible('sidebarCard'))

function reset(): void {
  catalog.resetFilters()
  router.replace('/katalog')
}
</script>

<template>
  <main class="container" id="catalog">
    <div class="catalog-layout">
      <!-- Боковая панель -->
      <aside class="sidebar">
        <CategoryList />

        <div v-if="sidebarCardVisible" class="sidebar-card">
          <h4>Нужен подбор по ГОСТ / ТУ?</h4>
          <p>Поможем подобрать плотность и ширину рулона.</p>
          <a :href="telHref(phone)" class="btn-sm-green">📞 {{ phone }}</a>
        </div>
      </aside>

      <!-- Основной контент -->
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

        <!-- Пустой результат -->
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

        <!-- Сетка / список -->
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
  </main>
</template>
