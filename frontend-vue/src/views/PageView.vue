<script setup lang="ts">
import { useRoute } from 'vue-router'
const route = useRoute()
</script>

<template>
  <section class="container" style="padding: 24px 0;">
    <h1>Статическая страница (заглушка)</h1>
    <p>slug: {{ route.params.slug }}</p>
  </section>
</template>
