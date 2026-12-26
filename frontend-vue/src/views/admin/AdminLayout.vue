<script setup lang="ts">
import { useAuthStore } from '@/stores/auth'
const auth = useAuthStore()
</script>

<template>
  <section class="container" style="padding: 24px 0;">
    <h1>Админка (заглушка)</h1>
    <p>Пользователь: {{ auth.user?.name || '—' }}</p>
    <p><a href="/">← На сайт</a></p>
  </section>
</template>
