<script setup lang="ts">
import { computed } from 'vue'
import { useSettingsStore } from '@/stores/settings'
import { telHref } from '@/utils/format'
import { downloadPriceList } from '@/utils/priceList'
import { useCartStore } from '@/stores/cart'

const cart = useCartStore()  
const settings = useSettingsStore()
const g = computed(() => settings.general)
const r = computed(() => g.value.requisites || { ogrn: '', inn: '', kpp: '' })
</script>

<template>
  <footer class="footer" v-if="settings.isVisible('footer')">
    <div class="container">
      <div class="footer-grid">
        <div>
          <RouterLink to="/" class="logo">
            <img :src="settings.tech.logoUrl || '/images/logo-icon.png'" class="logo-icon" :alt="g.brandName || 'ТехТекстиль'" />
            <div class="logo-text">
              <strong>{{ g.brandName }}</strong>
              <span>Интернет-магазин {{ String(g.domain || '').split('•')[0].trim() }}</span>
            </div>
          </RouterLink>
          <div class="footer-requisites">
            <strong>Адрес:</strong> {{ g.fullAddress }}<br />
            <strong>ОГРН:</strong> {{ r.ogrn }}<br />
            <strong>ИНН:</strong> {{ r.inn }} · <strong>КПП:</strong> {{ r.kpp }}
          </div>
        </div>

        <div>
          <h5>Компания</h5>
          <ul>
            <li><RouterLink to="/p/about">О компании</RouterLink></li>
            <li><a href="#" @click.prevent="downloadPriceList">Прайс-лист</a></li>
            <li><a href="#" @click.prevent="cart.open()">Оформить заявку</a></li>
            <li><RouterLink to="/admin">Панель управления</RouterLink></li>
          </ul>
        </div>

        <div>
          <h5>Условия</h5>
          <ul>
            <li><RouterLink to="/p/delivery">Доставка и оплата</RouterLink></li>
            <li><RouterLink to="/p/offer">Договор оферты</RouterLink></li>
            <li><RouterLink to="/p/privacy">Политика обработки ПДн</RouterLink></li>
          </ul>
        </div>

        <div>
          <h5>Контакты</h5>
          <ul>
            <li>
              <a :href="telHref(g.phone)" style="font-weight:700;color:var(--green-900);font-size:15px;">
                {{ g.phone }}
              </a>
            </li>
            <li v-if="g.phone2"><a :href="telHref(g.phone2)">{{ g.phone2 }}</a></li>
            <li><a :href="'mailto:' + g.email">{{ g.email }}</a></li>
          </ul>
        </div>
      </div>

      <div class="footer-bottom">
        <span>{{ g.footerBottomLeft }}</span>
        <span>{{ g.footerBottomRight }}</span>
      </div>
    </div>
  </footer>
</template>
