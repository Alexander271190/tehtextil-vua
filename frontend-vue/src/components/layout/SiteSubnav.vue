<script setup lang="ts">
import { useSettingsStore } from '@/stores/settings'
import { downloadPriceList } from '@/utils/priceList'  

const settings = useSettingsStore()
</script>

<template>
  <nav class="subnav" v-if="settings.isVisible('subnav')">
    <div class="container subnav-inner">
      <RouterLink to="/katalog" active-class="active">Каталог товаров</RouterLink>
      <RouterLink to="/p/about" active-class="active">О компании</RouterLink>
      <a href="#" class="hl" @click.prevent="downloadPriceList">Прайс-лист</a>
      <RouterLink to="/p/delivery" active-class="active">Условия доставки</RouterLink>
      <RouterLink to="/p/offer" active-class="active">Оплата и НДС</RouterLink>
      <RouterLink to="/p/privacy" active-class="active">Политика ПДн</RouterLink>
    </div>
  </nav>
</template>
