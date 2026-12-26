// ============================================
// Pinia-store корзины/заявки
// Замена state.cart + addToCart/removeFromCart/updateCartUI из 08-catalog.js
// ============================================

import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import { http } from '@/api/client'
import { useCatalogStore } from './catalog'
import type { CartItem, Product } from '@/types/models'

const STORAGE_KEY = 'tt_cart'

// --- Загрузка из localStorage (при первом открытии) ---
function loadFromStorage(): CartItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed
      .filter((x: any) => x && typeof x.id === 'string' && Number.isFinite(Number(x.qty)))
      .map((x: any) => ({ id: String(x.id), qty: Math.max(1, Math.floor(Number(x.qty) || 1)) }))
  } catch {
    return []
  }
}

export interface DetailedCartItem extends CartItem {
  product: Product | undefined
  title: string
  unit: string
  price: number | null
  hasPrice: boolean
  lineTotal: number | null
}

export const useCartStore = defineStore('cart', () => {
  const catalog = useCatalogStore()

  // --- State ---
  const items = ref<CartItem[]>(loadFromStorage())
  const isOpen = ref<boolean>(false)

  // --- Persist в localStorage ---
  watch(items, (val) => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(val))
    } catch { /* quota exceeded — игнорируем */ }
  }, { deep: true })

  // --- Getters ---

  /** Общее количество единиц (для бейджа на кнопке корзины). */
  const count = computed<number>(() =>
    items.value.reduce((s, i) => s + i.qty, 0)
  )

  /** Развёрнутые позиции: с title/price/unit из catalog.products. */
  const detailedItems = computed<DetailedCartItem[]>(() => {
    return items.value.map(it => {
      const p = catalog.products.find(x => x.id === it.id)
      const hasP = p ? (p.price !== null && p.price !== undefined && p.price !== '' && !isNaN(Number(p.price))) : false
      const price = hasP ? Number(p!.price) : null
      const lineTotal = hasP ? price! * it.qty : null
      return {
        id: it.id,
        qty: it.qty,
        product: p,
        title: p?.title || '(удалённый товар)',
        unit: p?.unit || '',
        price,
        hasPrice: hasP,
        lineTotal,
      }
    })
  })

  /** Есть ли позиции без известной цены (для примечания «* Позиции по запросу рассчитает менеджер»). */
  const hasRequestItems = computed<boolean>(() =>
    detailedItems.value.some(d => !d.hasPrice)
  )

  /** Сумма только тех позиций, у которых есть цена. */
  const total = computed<number>(() =>
    detailedItems.value.reduce((s, d) => s + (d.lineTotal || 0), 0)
  )

  /** Количество «битых» позиций (товар был удалён с бэка). */
  const hasMissingProducts = computed<boolean>(() =>
    detailedItems.value.some(d => !d.product)
  )

  // --- Actions ---

  /**
   * Добавить товар в корзину.
   * Возвращает Product, если добавление успешно, иначе undefined.
   */
  function add(id: string, qty: number = 1): Product | undefined {
    const p = catalog.products.find(x => x.id === id)
    if (!p) return undefined
    const ex = items.value.find(i => i.id === id)
    if (ex) ex.qty += qty
    else items.value.push({ id, qty: Math.max(1, qty) })
    return p
  }

  /** Удалить позицию целиком. */
  function remove(id: string): void {
    items.value = items.value.filter(i => i.id !== id)
  }

  /** Установить точное количество (0 = удалить). */
  function setQty(id: string, qty: number): void {
    const q = Math.max(0, Math.floor(qty))
    if (q === 0) return remove(id)
    const ex = items.value.find(i => i.id === id)
    if (ex) ex.qty = q
  }

  /** Очистить корзину. */
  function clear(): void {
    items.value = []
  }

  /** Открыть/закрыть drawer. */
  function open(): void { isOpen.value = true }
  function close(): void { isOpen.value = false }
  function toggle(): void { isOpen.value = !isOpen.value }

  /**
   * Удалить позиции, которых больше нет в catalog (после перезагрузки bootstrap).
   * Вызывать из App.vue после catalog.load().
   */
  function pruneMissing(): void {
    items.value = items.value.filter(it => catalog.products.some(p => p.id === it.id))
  }

  /**
   * Отправить заявку на бэк.
   * Бэк сам пересчитывает цены по БД — клиент шлёт только id и qty.
   */
  async function submit(payload: {
    company?: string
    contact: string
    delivery?: string
  }): Promise<{ order_num: string }> {
    const body = {
      company: payload.company || '',
      contact: payload.contact,
      delivery: payload.delivery || '',
      items: items.value.map(i => ({ id: i.id, qty: i.qty })),
    }
    const res = await http.post<{ order_num: string }>('/orders', body)
    clear()
    return res
  }

  return {
    // state
    items,
    isOpen,
    // getters
    count,
    detailedItems,
    hasRequestItems,
    total,
    hasMissingProducts,
    // actions
    add,
    remove,
    setQty,
    clear,
    open,
    close,
    toggle,
    pruneMissing,
    submit,
  }
})
