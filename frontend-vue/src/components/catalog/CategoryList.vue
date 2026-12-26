<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useCatalogStore } from '@/stores/catalog'

const catalog = useCatalogStore()
const router = useRouter()

interface CatItem {
  id: string
  name: string
  count: number
}

const items = computed<CatItem[]>(() => {
  const counts = catalog.categoryCounts
  return [
    { id: 'all', name: 'Все категории', count: counts.all || 0 },
    ...catalog.categories.map(c => ({
      id: c.id,
      name: c.name,
      count: counts[c.id] || 0,
    })),
  ]
})

function select(id: string): void {
  catalog.selectCategory(id)
  // Если мы на странице каталога — обновить URL (чтобы можно было расшарить ссылку)
  if (router.currentRoute.value.path.startsWith('/katalog')) {
    if (id === 'all') router.replace('/katalog')
    else router.replace('/katalog?cat=' + encodeURIComponent(id))
  }
}
</script>

<template>
  <div class="cat-box">
    <div class="cat-box-header">
      <strong>Категории</strong>
      <span>{{ catalog.products.length }} товаров</span>
    </div>
    <ul class="cat-list">
      <li v-for="c in items" :key="c.id">
        <button
          class="cat-item"
          :class="{ active: catalog.currentCategory === c.id }"
          @click="select(c.id)"
        >
          <span>{{ c.name }}</span>
          <span class="cnt">{{ c.count }}</span>
        </button>
      </li>
    </ul>
  </div>
</template>
