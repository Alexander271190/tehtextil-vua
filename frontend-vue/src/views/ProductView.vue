<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { productsApi } from '@/api/products'
import { useSettingsStore } from '@/stores/settings'
import { useCartStore } from '@/stores/cart'
import { useCatalogStore } from '@/stores/catalog'
import { toast } from '@/composables/useToast'
import { useSeoMeta } from '@/composables/useSeoMeta'  
import { ART_SVG } from '@/utils/constants'
import { formatPrice, hasPrice, telHref } from '@/utils/format'
import { copyProductLink } from '@/utils/slug'
import ProductCard from '@/components/product/ProductCard.vue'
import type { Product } from '@/types/models'

const route = useRoute()
const settings = useSettingsStore()
const cart = useCartStore()
const catalog = useCatalogStore()

const loading = ref(true)
const notFound = ref(false)
const product = ref<Product | null>(null)
const related = ref<Product[]>([])
const activeImg = ref<string>('')

const ordersEnabled = computed(() => settings.ordersEnabled)
const phone = computed(() => settings.general.phone || '')
const currency = computed(() => settings.tech.currency || '₽')

// SEO-мета (обновляется при смене товара)
useSeoMeta({
  title: computed(() => product.value
    ? (product.value.seo_title || `${product.value.title} — купить оптом | ТехТекстиль`)
    : 'Товар не найден | ТехТекстиль'),
  description: computed(() => product.value
    ? (product.value.seo_description || (product.value.description || '').replace(/<[^>]+>/g, '').slice(0, 160))
    : ''),
  canonical: computed(() => product.value?.slug
    ? `${location.origin}/tovar/${product.value.slug}`
    : undefined),
  ogImage: computed(() => product.value?.image
    ? `${location.origin}${product.value.image}`
    : undefined),
  jsonLd: computed(() => product.value ? {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.value.title,
    description: product.value.description || '',
    offers: {
      '@type': 'Offer',
      priceCurrency: 'RUB',
      price: product.value.price != null ? String(product.value.price) : undefined,
      availability: product.value.in_stock ? 'InStock' : 'PreOrder',
    },
  } : undefined),
})

const hasP = computed(() => product.value ? hasPrice(product.value) : false)
const gallery = computed<string[]>(() => {
  if (!product.value) return []
  const g: string[] = []
  if (product.value.image) g.push(product.value.image)
  if (Array.isArray(product.value.gallery)) {
    product.value.gallery.forEach(src => { if (src) g.push(src) })
  }
  return g
})
const mainImgSrc = computed(() => activeImg.value || gallery.value[0] || '')
const mainImgSvg = computed(() => {
  if (!product.value) return ''
  return ART_SVG[product.value.art] || ART_SVG.whiteFold
})

const catHref = computed(() => {
  if (!product.value) return '/katalog'
  const cat = catalog.categories.find(c => c.id === product.value!.category_id)
  return cat?.slug ? '/katalog/' + cat.slug : '/katalog?cat=' + product.value.category_id
})

const catLabel = computed(() => product.value ? catalog.categoryName(product.value.category_id) : '')

async function load(slug: string): Promise<void> {
  loading.value = true
  notFound.value = false
  product.value = null
  related.value = []
  activeImg.value = ''
  try {
    const data = await productsApi.getPublic(slug)
    product.value = data.product
    related.value = data.related || []
  } catch (e: any) {
    if (e?.status === 404) notFound.value = true
    else toast.error(e?.message || 'Ошибка загрузки товара')
  } finally {
    loading.value = false
  }
}

onMounted(() => load(String(route.params.slug || '')))
watch(() => route.params.slug, (s) => { if (s) load(String(s)) })

function switchImg(src: string): void {
  activeImg.value = src
}

function addToCart(): void {
  if (!product.value) return
  const added = cart.add(product.value.id, 1)
  if (added) {
    toast.success(hasP.value
      ? '«' + added.title.slice(0, 32) + '...» добавлен'
      : 'Запрос цены добавлен')
  }
}

async function copyLink(): Promise<void> {
  if (!product.value?.slug) return
  const ok = await copyProductLink(product.value.slug)
  if (ok) toast.success('Ссылка скопирована')
  else toast.error('Не удалось скопировать')
}
</script>

<template>
  <section class="container" style="padding-bottom: 40px;">
    <!-- Загрузка -->
    <div v-if="loading" style="padding: 40px 0; text-align: center;">
      Загрузка…
    </div>

    <!-- 404 -->
    <div v-else-if="notFound" style="padding: 60px 0; text-align: center;">
      <h2>Товар не найден</h2>
      <p><RouterLink to="/">На главную</RouterLink></p>
    </div>

    <!-- Товар -->
    <template v-else-if="product">
      <div class="breadcrumbs">
        <RouterLink to="/">Главная</RouterLink>
        › <RouterLink :to="catHref">{{ catLabel }}</RouterLink>
        › <span>{{ product.title }}</span>
      </div>

      <div class="pp-grid">
        <!-- Галерея -->
        <div class="pp-gallery">
          <div class="pp-main">
            <img
              v-if="mainImgSrc"
              :src="mainImgSrc"
              :alt="product.image_alt || product.title"
            />
            <span v-else v-html="mainImgSvg"></span>
          </div>
          <div v-if="gallery.length > 1" class="pp-thumbs">
            <button
              v-for="(src, i) in gallery"
              :key="i"
              class="pp-thumb"
              :class="{ active: mainImgSrc === src }"
              @click="switchImg(src)"
            >
              <img :src="src" alt="" />
            </button>
          </div>
        </div>

        <!-- Инфо -->
        <div class="pp-info">
          <h1>{{ product.title }}</h1>
          <div class="pp-stock" :class="product.in_stock ? 'in' : 'out'">
            {{ product.in_stock ? '✓ В наличии на складе' : 'Под заказ' }}
          </div>

          <div class="pp-price">
            <template v-if="hasP">
              <strong>{{ formatPrice(product.price!, currency) }}</strong>
              <small>/ {{ product.unit }}</small>
            </template>
            <span v-else class="price-on-request">Цена по запросу</span>
          </div>

          <div class="pp-actions">
            <template v-if="!ordersEnabled">
              <a
                class="btn-card-request"
                style="padding:12px 24px;font-size:15px;text-decoration:none;"
                :href="telHref(phone)"
              >📞 Заказать по телефону</a>
            </template>
            <template v-else>
              <button
                :class="hasP ? 'btn-card-primary' : 'btn-card-request'"
                style="padding:12px 24px;font-size:15px;"
                @click="addToCart"
              >{{ hasP ? 'Добавить в заявку' : 'Запросить стоимость' }}</button>
            </template>
            <button
              class="btn-card-more"
              style="padding:12px 18px;"
              @click="copyLink"
            >🔗 Копировать ссылку</button>
            <RouterLink
              class="btn-card-more"
              :to="catHref"
              style="padding:12px 18px;"
            >Другие товары категории</RouterLink>
          </div>

          <table class="specs-table">
            <tr><td>В рулоне / фасовка</td><td><strong>{{ product.roll || '—' }}</strong></td></tr>
            <tr><td>Плотность</td><td><strong>{{ product.density || '—' }}</strong></td></tr>
            <tr><td>Ширина / размер</td><td><strong>{{ product.width || '—' }}</strong></td></tr>
            <tr><td>Артикул</td><td><strong>{{ product.sku || product.id }}</strong></td></tr>
          </table>
        </div>
      </div>

      <!-- Описание -->
      <div class="pp-description">
        <h2>Описание</h2>
        <div
          class="pp-description-content"
          v-html="product.description || '<p>Описание не заполнено</p>'"
        ></div>
      </div>

      <!-- Похожие -->
      <div v-if="related.length" class="pp-related">
        <h2>Похожие товары</h2>
        <div class="products-grid">
          <ProductCard v-for="r in related" :key="r.id" :product="r" />
        </div>
      </div>
    </template>
  </section>
</template>
