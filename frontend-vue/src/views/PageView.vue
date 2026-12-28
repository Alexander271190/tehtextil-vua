<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { pagesApi } from '@/api/pages'
import type { Page } from '@/types/models'
import { useSeoMeta } from '@/composables/useSeoMeta'
  
const route = useRoute()
const loading = ref(true)
const notFound = ref(false)
const page = ref<Page | null>(null)

useSeoMeta({
  title: computed(() => page.value
    ? (page.value.seo_title || page.value.title)
    : 'Страница не найдена | ТехТекстиль'),
  description: computed(() => page.value?.seo_description || ''),
  canonical: computed(() => page.value?.slug
    ? `${location.origin}/p/${page.value.slug}`
    : undefined),
})

async function load(slug: string): Promise<void> {
  loading.value = true
  notFound.value = false
  page.value = null
  try {
    const data = await pagesApi.getPublic(slug)
    page.value = data
    window.scrollTo({ top: 0 })
  } catch (e: any) {
    if (e?.status === 404) notFound.value = true
  } finally {
    loading.value = false
  }
}

onMounted(() => load(String(route.params.slug || '')))
watch(() => route.params.slug, (s) => { if (s) load(String(s)) })
</script>

<template>
  <section class="container">
    <div v-if="loading" style="padding: 40px 0; text-align: center;">Загрузка…</div>

    <div v-else-if="notFound" style="padding: 60px 0; text-align: center;">
      <h2>Страница не найдена</h2>
      <p><RouterLink to="/">На главную</RouterLink></p>
    </div>

    <article v-else-if="page" class="static-article">
      <h1>{{ page.title }}</h1>
      <div class="static-content" v-html="page.content || ''"></div>
    </article>
  </section>
</template>
