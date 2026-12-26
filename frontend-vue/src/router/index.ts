// ============================================
// Vue Router 4 — маршруты SPA
// Замена frontend/js/14-router.js
// ============================================

import { createRouter, createWebHistory } from 'vue-router'
import type { RouteRecordRaw } from 'vue-router'

const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/views/HomeView.vue'),
    meta: { pageType: 'home' },
  },
  {
    path: '/katalog/:slug?',
    name: 'catalog',
    component: () => import('@/views/CatalogView.vue'),
    meta: { pageType: 'catalog' },
  },
  {
    path: '/tovar/:slug',
    name: 'product',
    component: () => import('@/views/ProductView.vue'),
    meta: { pageType: 'product' },
  },
  {
    path: '/p/:slug',
    name: 'page',
    component: () => import('@/views/PageView.vue'),
    meta: { pageType: 'page' },
  },
  {
    path: '/admin',
    name: 'admin',
    component: () => import('@/views/admin/AdminLayout.vue'),
    meta: { requiresAuth: true, pageType: 'admin' },
  },
  {
    path: '/:pathMatch(.*)*',
    name: 'not-found',
    component: () => import('@/views/NotFoundView.vue'),
    meta: { pageType: 'not-found' },
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    // При навигации назад — восстановить позицию скролла
    if (savedPosition) return savedPosition
    // При переходе на якорь (#catalog и т.п.) — прокрутить к нему
    if (to.hash) return { el: to.hash, behavior: 'smooth' }
    // Иначе — в начало страницы
    return { top: 0 }
  },
})

// ============================================
// Navigation guard: защита /admin
// ============================================
// Проверяем через auth store, но не импортируем его на верхнем уровне,
// чтобы избежать циклических зависимостей (router → store → router).
// Импорт внутри guard безопасен.
router.beforeEach(async (to) => {
  if (!to.meta.requiresAuth) return true

  // Динамический импорт
  const { useAuthStore } = await import('@/stores/auth')
  const auth = useAuthStore()

  // Если пользователь ещё не инициализирован — попробовать init
  if (!auth.isAuthenticated) {
    try {
      await auth.init()
    } catch { /* останется неавторизованным */ }
  }

  if (!auth.isAuthenticated) {
    // Не авторизован → на главную. AdminLayout сам покажет форму логина,
    // если когда-то туда попадёт авторизованный пользователь.
    return { path: '/', query: { login: '1' } }
  }

  return true
})

export default router
