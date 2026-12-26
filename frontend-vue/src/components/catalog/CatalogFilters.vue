<script setup lang="ts">
import { useCatalogStore, type SortKey } from '@/stores/catalog'

const catalog = useCatalogStore()
</script>

<template>
  <div class="toolbar">
    <label>
      Сортировка:
      <select v-model="catalog.sortBy">
        <option value="default">По умолчанию</option>
        <option value="price-asc">Цена ↑</option>
        <option value="price-desc">Цена ↓</option>
        <option value="name">Название (А–Я)</option>
      </select>
    </label>

    <label class="checkbox-pill">
      <input type="checkbox" v-model="catalog.inStockOnly" />
      Только в наличии
    </label>

    <label class="checkbox-pill">
      <input type="checkbox" v-model="catalog.hideRequestOnly" />
      С известной ценой
    </label>

    <div class="view-toggle">
      <button
        :class="{ active: catalog.view === 'grid' }"
        @click="catalog.setView('grid')"
      >▦</button>
      <button
        :class="{ active: catalog.view === 'list' }"
        @click="catalog.setView('list')"
      >☰</button>
    </div>
  </div>
</template>
