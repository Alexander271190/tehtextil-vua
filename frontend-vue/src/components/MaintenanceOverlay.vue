<script setup lang="ts">
import { useSettingsStore } from '@/stores/settings'
import { useAuthStore } from '@/stores/auth'

const settings = useSettingsStore()
const auth = useAuthStore()

function openLogin(): void {
  // Временная заглушка: редирект в админку (форма логина будет там)
  location.href = '/admin'
}
</script>

<template>
  <div class="maintenance-overlay">
    <div class="maintenance-box">
      <img :src="settings.tech.logoUrl || '/images/logo-icon.png'" alt="" style="height:56px;object-fit:contain;margin-bottom:8px;" />
      <h2>{{ settings.general.brandName || 'ТехТекстиль' }}</h2>
      <p>{{ settings.tech.maintenanceText || 'Сайт на техническом обслуживании.' }}</p>
      <p v-if="settings.general.phone">
        <a :href="'tel:' + settings.general.phone.replace(/[^\d+]/g, '')" class="btn">
          📞 {{ settings.general.phone }}
        </a>
      </p>
      <button class="btn-outline" @click="openLogin">
        Вход для сотрудников
      </button>
    </div>
  </div>
</template>

<style scoped>
.maintenance-overlay {
  position: fixed;
  inset: 0;
  background: #f4f6f5;
  z-index: 250;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  text-align: center;
}
.maintenance-box {
  background: #fff;
  border: 1px solid #dfe6e2;
  border-radius: 18px;
  padding: 32px 26px;
  max-width: 520px;
  width: 100%;
  box-shadow: 0 16px 40px rgba(15, 35, 25, 0.18);
}
.maintenance-box h2 {
  color: #1b4332;
  margin: 12px 0 8px;
  font-size: 22px;
}
.maintenance-box p {
  color: #5a6760;
  margin-bottom: 14px;
  font-size: 14px;
}
.btn {
  display: inline-block;
  padding: 10px 18px;
  background: #388e3c;
  color: #fff;
  border-radius: 10px;
  text-decoration: none;
  font-weight: 600;
  margin: 0 4px;
}
.btn-outline {
  display: inline-block;
  padding: 9px 16px;
  background: #fff;
  color: #1b4332;
  border: 1px solid #dfe6e2;
  border-radius: 10px;
  font-weight: 500;
  font-size: 13px;
  cursor: pointer;
  margin: 8px 4px 0;
}
.btn-outline:hover {
  border-color: #388e3c;
  background: #f2f8f3;
}
</style>
