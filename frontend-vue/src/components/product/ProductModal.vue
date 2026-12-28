<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useCatalogStore } from '@/stores/catalog'
import { useCartStore } from '@/stores/cart'
import { useSettingsStore } from '@/stores/settings'
import { useProductModal } from '@/composables/useProductModal'
import { toast } from '@/composables/useToast'
import { ART_SVG } from '@/utils/constants'
import { formatPrice, hasPrice, telHref } from '@/utils/format'
import { copyProductLink } from '@/utils/slug'

const catalog = useCatalogStore()
const cart = useCartStore()
const settings = useSettingsStore()
const modal = useProductModal()

const qty = ref(1)

// Сброс количества при открытии нового товара
watch(() => modal.productId.value, () => { qty.value = 1 })

const product = computed(() => {
  if (!modal.productId.value) return null
  return catalog.findById(modal.productId.value) || null
})

const isOpen = computed(() => !!product.value)
const p = computed(() => product.value)
const hasP = computed(() => p.value ? hasPrice(p.value) : false)
const img = computed(() => {
  if (!p.value) return ''
  return p.value.image || ART_SVG[p.value.art] || ART_SVG.whiteFold
})
const catName = computed(() => p.value ? catalog.categoryName(p.value.category_id) : '')
const ordersEnabled = computed(() => settings.ordersEnabled)
const currency = computed(() => settings.tech.currency || '₽')
const phone = computed(() => settings.general.phone || '')

function close(): void {
  modal.close()
}

function step(delta: number): void {
  qty.value = Math.max(1, qty.value + delta)
}

function addToCart(): void {
  if (!p.value) return
  const added = cart.add(p.value.id, qty.value)
  if (added) {
    toast.success(hasP.value
      ? `«${added.title.slice(0, 32)}...» добавлен`
      : 'Запрос цены добавлен')
    close()
  }
}

async function copyLink(): Promise<void> {
  if (!p.value?.slug) {
    toast.warning('У товара нет ссылки')
    return
  }
  const ok = await copyProductLink(p.value.slug)
  if (ok) toast.success('Ссылка скопирована')
  else toast.error('Не удалось скопировать')
}
</script>

<template>
  <div
    v-if="isOpen"
    class="modal-overlay open"
    @click.self="close"
  >
    <div class="modal">
      <button class="modal-close" @click="close">×</button>

      <div class="product-modal-grid">
        <!-- Картинка / SVG -->
        <div class="product-modal-img">
          <img v-if="p!.image" :src="p!.image" :alt="p!.title" />
          <span v-else v-html="img"></span>
        </div>

        <!-- Информация -->
        <div class="product-modal-info">
          <div style="font-size:12px;color:var(--text-muted);text-transform:uppercase;margin-bottom:4px;">
            {{ catName }}
          </div>
          <h3>{{ p!.title }}</h3>
          <div style="color:var(--green-800);font-weight:600;font-size:13.5px;">
            {{ p!.in_stock ? '✓ Есть в наличии' : 'Под заказ' }}
          </div>

          <table class="specs-table">
            <tr><td>В рулоне</td><td><strong>{{ p!.roll || '—' }}</strong></td></tr>
            <tr><td>Плотность</td><td><strong>{{ p!.density || '—' }}</strong></td></tr>
            <tr><td>Ширина</td><td><strong>{{ p!.width || '—' }}</strong></td></tr>
          </table>

          <div>
            <div v-if="hasP" class="price-value" style="font-size:24px;">
              {{ formatPrice(p!.price!, currency) }} <small>/ {{ p!.unit }}</small>
            </div>
            <div v-else class="price-on-request" style="font-size:19px;">Цена по запросу</div>
          </div>

          <div class="modal-buy-row">
            <!-- ordersEnabled=false → телефон -->
            <a
              v-if="!ordersEnabled"
              class="btn-card-request"
              style="padding:10px 20px;font-size:14px;text-decoration:none;"
              :href="telHref(phone)"
            >📞 Заказать по телефону</a>

            <!-- ordersEnabled=true → qty + кнопка -->
            <template v-else>
              <div class="qty-control">
                <button @click="step(-1)">−</button>
                <input type="text" :value="qty" readonly />
                <button @click="step(1)">+</button>
              </div>
              <button
                :class="hasP ? 'btn-card-primary' : 'btn-card-request'"
                style="padding:10px 20px;font-size:14px;"
                @click="addToCart"
              >{{ hasP ? 'Добавить в заявку' : 'Запросить стоимость' }}</button>
            </template>
          </div>

          <div class="modal-desc" v-html="p!.description || ''"></div>

          <div style="margin-top:14px;padding-top:12px;border-top:1px solid var(--border);display:flex;gap:8px;flex-wrap:wrap;align-items:center;font-size:12.5px;">
            <RouterLink
              v-if="p!.slug"
              :to="'/tovar/' + p!.slug"
              style="color:var(--green-800);font-weight:600;"
              @click="close"
            >🔗 Открыть страницу товара</RouterLink>
            <button
              type="button"
              class="btn-card-more"
              style="padding:4px 10px;font-size:12px;"
              @click="copyLink"
            >Копировать ссылку</button>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
