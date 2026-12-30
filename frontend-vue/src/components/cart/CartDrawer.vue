<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useCartStore } from '@/stores/cart'
import { useSettingsStore } from '@/stores/settings'
import { useCatalogStore } from '@/stores/catalog'
import { toast } from '@/composables/useToast'
import { formatPrice } from '@/utils/format'
import { telHref } from '@/utils/format'
  
const cart = useCartStore()
const settings = useSettingsStore()
const catalog = useCatalogStore()
const phone = computed(() => settings.general.phone || '')
const ordersEnabled = computed(() => settings.ordersEnabled)
const company = ref('')
const contact = ref('')
const delivery = ref('')

const deliveryOptions = computed(() => settings.delivery.deliveryOptions || ['Самовывоз'])
const currency = computed(() => settings.tech.currency || '₽')
const sum = computed(() => cart.total)

// Сброс полей при закрытии drawer
watch(() => cart.isOpen, (open) => {
  if (!open) {
    // Поля НЕ сбрасываем — чтобы пользователь мог вернуться и продолжить
  }
})

async function submit(): Promise<void> {
  if (!contact.value.trim()) {
    toast.warning('Укажите контакт')
    return
  }
  try {
    const res = await cart.submit({
      company: company.value.trim(),
      contact: contact.value.trim(),
      delivery: delivery.value,
    })
    toast.success('Заявка №' + res.order_num + ' отправлена')
    cart.close()
    company.value = ''
    contact.value = ''
    delivery.value = ''
  } catch (e: any) {
    toast.error(e?.message || 'Не удалось отправить')
  }
}
</script>

<template>
  <!-- Overlay -->
  <div
    class="drawer-overlay"
    :class="{ open: cart.isOpen }"
    @click="cart.close()"
  ></div>

  <!-- Drawer -->
  <aside class="drawer" :class="{ open: cart.isOpen }">
    <div class="drawer-header">
      <div>
        <strong style="font-size:16px;">Заявка / Корзина</strong>
        <div style="font-size:12px;opacity:.8;">Опт и розница • С НДС</div>
      </div>
      <button
        @click="cart.close()"
        style="background:none;border:none;color:#fff;font-size:22px;cursor:pointer;"
      >×</button>
    </div>

    <!-- Пустая корзина -->
    <div v-if="!cart.items.length" class="drawer-body">
      <div style="text-align:center;padding:40px 10px;color:var(--text-muted);">
        <div style="font-size:36px;margin-bottom:8px;">📋</div>
        <strong>Заявка пуста</strong><br />
        Добавьте товары из каталога.
      </div>
    </div>

    <!-- С позициями -->
    <template v-else>
      <div class="drawer-body">
        <!-- Позиции -->
        <div v-for="it in cart.detailedItems" :key="it.id" class="cart-item">
          <div class="cart-item-info">
            <strong>{{ it.title }}</strong>
            <div style="color:var(--text-muted);font-size:12px;">
              {{ it.qty }} × {{ it.unit }}
            </div>
            <div
              style="margin-top:4px;font-weight:600;"
              :style="{ color: it.hasPrice ? 'var(--green-900)' : '#9a5b00' }"
            >
              {{ it.hasPrice ? formatPrice(it.lineTotal!, currency) : 'Цена по запросу' }}
            </div>
          </div>
          <button
            class="cart-item-remove"
            @click="cart.remove(it.id)"
          >×</button>
        </div>

        <!-- Реквизиты -->
        <div class="b2b-fields">
          <div style="font-size:12.5px;font-weight:600;color:var(--green-900);margin-top:4px;">
            Реквизиты для счёта / КП:
          </div>
          <input
            v-model="company"
            type="text"
            placeholder="Организация или ИНН"
          />
          <input
            v-model="contact"
            type="text"
            placeholder="Контактное лицо и телефон *"
          />
          <select v-model="delivery">
            <option v-for="opt in deliveryOptions" :key="opt" :value="opt">
              {{ opt }}
            </option>
          </select>
        </div>

        <div v-if="cart.hasMissingProducts" style="font-size:12px;color:#9a5b00;margin-top:8px;">
          ⚠ Некоторые товары удалены и будут исключены из заявки
        </div>
      </div>

      <div class="drawer-footer">
        <div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:10px;">
          <span style="font-size:13.5px;color:var(--text-muted);">Итого:</span>
          <strong style="font-size:18px;color:var(--green-900);">
            {{ formatPrice(sum, currency) }}
          </strong>
        </div>
        <div v-if="cart.hasRequestItems" style="font-size:12px;color:#9a5b00;margin-bottom:10px;">
          * Позиции «по запросу» рассчитает менеджер.
        </div>
<template v-if="ordersEnabled">
  <button class="btn-card-primary" style="width:100%;padding:11px;font-size:14.5px;" @click="submit">
    Отправить заявку
  </button>
</template>
<template v-else>
  <div style="font-size:13px;color:#9a5b00;margin-bottom:10px;">
    Приём онлайн-заявок временно отключён.
  </div>
  <a
    class="btn-card-request"
    style="width:100%;padding:11px;font-size:14px;text-decoration:none;text-align:center;display:block;"
    :href="telHref(phone)"
  >📞 Позвонить по телефону</a>
</template>
      </div>
    </template>
  </aside>
</template>
