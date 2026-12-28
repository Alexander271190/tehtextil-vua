<script setup lang="ts">
import { computed } from 'vue'
import type { Product } from '@/types/models'
import { ART_SVG } from '@/utils/constants'
import { formatPrice, hasPrice, telHref } from '@/utils/format'
import { useSettingsStore } from '@/stores/settings'
import { useCatalogStore } from '@/stores/catalog'
import { useCartStore } from '@/stores/cart'
import { useProductModal } from '@/composables/useProductModal'
import { toast } from '@/composables/useToast'
import { copyProductLink } from '@/utils/slug'

const props = defineProps<{ product: Product }>()

const settings = useSettingsStore()
const catalog = useCatalogStore()
const cart = useCartStore()
const modal = useProductModal()

const p = computed(() => props.product)
const cat = computed(() => catalog.categoryName(p.value.category_id))
const hasP = computed(() => hasPrice(p.value))
const img = computed(() => p.value.image || ART_SVG[p.value.art] || ART_SVG.whiteFold)
const isOrdersEnabled = computed(() => settings.ordersEnabled)
const currency = computed(() => settings.tech.currency || '₽')
const phone = computed(() => settings.general.phone || '')

function openModal(): void {
  modal.open(p.value.id)
}

function addToCart(): void {
  const added = cart.add(p.value.id, 1)
  if (added) {
    toast.success(hasP.value
      ? `«${added.title.slice(0, 32)}...» добавлен`
      : 'Запрос цены добавлен')
  }
}

async function copyLink(): Promise<void> {
  const ok = await copyProductLink(p.value.slug)
  if (ok) toast.success('Ссылка скопирована')
  else toast.error('Не удалось скопировать')
}
</script>

<template>
  <article class="product-card">
    <div class="product-thumb" @click="openModal">
      <span class="badge-stock">{{ p.badge || (p.in_stock ? 'В наличии' : 'Под заказ') }}</span>
      <span v-if="!hasP" class="badge-request">Уточнить цену</span>
      <img v-if="p.image" :src="p.image" :alt="p.title" />
      <span v-else v-html="img"></span>
    </div>

    <div class="product-body">
      <div class="product-cat-label">{{ cat }}</div>
      <div class="product-title" style="display:flex;justify-content:space-between;gap:6px;align-items:flex-start;">
        <span @click="openModal" style="cursor:pointer;">{{ p.title }}</span>
        <button
          type="button"
          title="Копировать ссылку"
          @click.stop="copyLink"
          style="background:none;border:none;color:var(--text-muted);font-size:14px;padding:0;flex-shrink:0;cursor:pointer;"
        >🔗</button>
      </div>

      <div class="product-specs">
        <span v-for="(s, i) in (p.specs || [])" :key="i" class="spec-chip">{{ s }}</span>
      </div>

      <div class="product-footer">
        <div class="price-row">
          <div v-if="hasP" class="price-value">
            {{ formatPrice(p.price!, currency) }} <small>/ {{ p.unit }}</small>
          </div>
          <div v-else class="price-on-request">Цена по запросу</div>
          <span style="font-size:11.5px;color:var(--text-muted);">с НДС</span>
        </div>

        <div class="card-actions">
          <!-- ordersEnabled=false → кнопка «Позвонить» -->
          <a
            v-if="!isOrdersEnabled"
            class="btn-card-request"
            style="text-decoration:none;text-align:center;"
            :href="telHref(phone)"
          >📞 Заказать по телефону</a>

          <!-- hasPrice=true → «В заявку» -->
          <button
            v-else-if="hasP"
            class="btn-card-primary"
            @click="addToCart"
          >В заявку</button>

          <!-- hasPrice=false → «Запросить цену» -->
          <button
            v-else
            class="btn-card-request"
            @click="addToCart"
          >Запросить цену</button>

          <button class="btn-card-more" @click="openModal">Подробнее</button>
        </div>
      </div>
    </div>
  </article>
</template>
