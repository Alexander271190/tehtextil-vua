<script setup lang="ts">
import { computed, ref } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { useCatalogStore } from '@/stores/catalog'
import { toast } from '@/composables/useToast'
import { useSeoMeta } from '@/composables/useSeoMeta'  
import { downloadPriceList } from '@/utils/priceList' 
import HeroSlider from '@/components/slider/HeroSlider.vue'
import CatalogBody from '@/components/catalog/CatalogBody.vue'
import ProductCard from '@/components/product/ProductCard.vue'

const settings = useSettingsStore()
const catalog = useCatalogStore()

useSeoMeta({
  title: computed(() => settings.tech.siteTitle || 'ООО «ТехТекстиль»'),
  description: computed(() => settings.tech.metaDescription || ''),
  canonical: computed(() => `${location.origin}/`),
})

const c = computed(() => settings.content)

const recommended = computed(() => {
  if (!settings.showRecommended) return []
  const count = settings.recommendedCount
  const rec = catalog.recommendedProducts
  const list = rec.length ? rec : catalog.products
  return list.slice(0, count)
})

const rfq = ref({
  org: '',
  contact: '',
  option: (settings.content.rfqOptions?.[0] || ''),
})

function submitRfq(e: Event): void {
  e.preventDefault()
  rfq.value = { org: '', contact: '', option: (c.value.rfqOptions?.[0] || '') }
  toast.success('Запрос отправлен!')
}
</script>

<template>
  <div>
    <!-- Слайдер -->
    <HeroSlider v-if="settings.isVisible('slider')" />

    <!-- Hero-баннер -->
    <section v-if="settings.isVisible('hero')" class="hero" id="heroSection">
      <div class="container hero-grid">
        <div>
          <div class="hero-tag">{{ c.heroTag }}</div>
          <h1>{{ c.heroTitle }}</h1>
          <p>{{ c.heroSubtitle }}</p>
          <div class="hero-features">
            <span v-for="(f, i) in (c.heroFeatures || [])" :key="i">{{ f }}</span>
          </div>
          <div class="hero-actions">
            <a href="#catalog" class="btn-white">{{ c.heroBtn1 || 'Перейти в каталог' }}</a>
            <button class="btn-outline-white" @click="downloadPriceList">{{ c.heroBtn2 || 'Скачать прайс-лист' }}</button>
          </div>
        </div>

        <div v-if="settings.isVisible('rfq')" class="rfq-mini">
          <h3>{{ c.rfqTitle }}</h3>
          <p>{{ c.rfqSubtitle }}</p>
          <form class="rfq-mini-form" @submit="submitRfq">
            <input v-model="rfq.org" type="text" placeholder="Название организации / ИНН" required />
            <input v-model="rfq.contact" type="text" placeholder="Телефон или e-mail" required />
            <select v-model="rfq.option">
              <option v-for="opt in (c.rfqOptions || [])" :key="opt" :value="opt">{{ opt }}</option>
            </select>
            <button type="submit" class="btn-accent full">Запросить цены</button>
          </form>
        </div>
      </div>
    </section>

    <!-- Рекомендуем -->
    <section
      v-if="recommended.length"
      class="container"
      id="recommendedSection"
      style="margin-bottom:26px;"
    >
      <div class="rec-head">
        <h2>{{ settings.recommendedTitle }}</h2>
        <span>Популярные позиции</span>
      </div>
      <div class="recommended-grid">
        <ProductCard v-for="p in recommended" :key="p.id" :product="p" />
      </div>
    </section>

    <!-- Каталог -->
    <section class="container" id="catalog">
      <CatalogBody />
    </section>

    <!-- B2B -->
    <section v-if="settings.isVisible('b2b')" class="b2b-strip" id="b2bStrip">
      <div class="container b2b-grid">
        <div v-for="(it, i) in (c.b2bItems || [])" :key="i" class="b2b-item">
          <div class="b2b-icon">{{ it.icon }}</div>
          <div>
            <h4>{{ it.title }}</h4>
            <p>{{ it.desc }}</p>
          </div>
        </div>
      </div>
    </section>
  </div>
</template>
