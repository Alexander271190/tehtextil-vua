<script setup lang="ts">
import { useCatalogStore } from '@/stores/catalog'
const catalog = useCatalogStore()
</script>

<template>
  <section class="container" style="padding: 24px 0;">
    <h1>ТехТекстиль — главная (заглушка)</h1>
    <p>Товаров загружено: {{ catalog.products.length }}</p>
    <p>Категорий: {{ catalog.categories.length }}</p>
    <p><a href="/katalog">→ Каталог</a></p>
  </section>
</template>
