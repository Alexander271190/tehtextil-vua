<script setup lang="ts">
import { useCatalogStore } from '@/stores/catalog'
const catalog = useCatalogStore()
</script>

<template>
  <section class="container" style="padding: 24px 0;">
    <h1>Каталог (заглушка)</h1>
    <p>Товаров: {{ catalog.filteredProducts.length }}</p>
  </section>
</template>
