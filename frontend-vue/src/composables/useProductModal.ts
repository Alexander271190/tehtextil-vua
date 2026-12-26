// ============================================
// Глобальное состояние модалки товара
// Замена window.openProductModal/closeProductModal из 08-catalog.js
// ============================================

import { ref } from 'vue'

const productId = ref<string | null>(null)

export function useProductModal() {
  return {
    productId,
    open: (id: string) => { productId.value = id },
    close: () => { productId.value = null },
    isOpen: () => !!productId.value,
  }
}
