<script setup lang="ts">
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import { useSettingsStore } from '@/stores/settings'
import { useCatalogStore } from '@/stores/catalog'
import { useCartStore } from '@/stores/cart'
import { telHref } from '@/utils/format'

const settings = useSettingsStore()
const catalog = useCatalogStore()
const cart = useCartStore()
const router = useRouter()

const g = computed(() => settings.general)

function scrollToCatalog(): void {
  if (router.currentRoute.value.path === '/') {
    document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' })
  } else {
    router.push('/katalog')
  }
}
</script>

<template>
  <header class="header">
    <div class="container header-inner">
      <RouterLink to="/" class="logo">
        <img :src="settings.tech.logoUrl || '/images/logo-icon.png'" class="logo-icon" :alt="g.brandName || 'ТехТекстиль'" />
        <div class="logo-text">
          <strong>{{ g.brandName }}</strong>
          <span>{{ g.domain }}</span>
        </div>
      </RouterLink>

      <button class="catalog-btn" @click="scrollToCatalog">
        ☰ Каталог ({{ catalog.products.length }})
      </button>

      <div class="search-box">
        <input
          v-model="catalog.searchQuery"
          type="text"
          placeholder="Поиск: брезент, вафельное полотно..."
        />
        <span class="search-ic">🔍</span>
      </div>

      <div class="header-contacts">
        <a :href="telHref(g.phone)" class="phone">{{ g.phone }}</a>
        <small>
          {{ g.phone2 ? g.phone2 + ' • опт и розница' : 'опт и розница' }}
        </small>
      </div>

      <button class="cart-btn" @click="cart.open()">
        🛒 Заявка <span class="cart-count">{{ cart.count }}</span>
      </button>
    </div>
  </header>
</template>
