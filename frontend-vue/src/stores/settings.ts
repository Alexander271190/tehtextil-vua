// ============================================
// Pinia-store настроек (general, content, colors, visibility, cardSettings, tech, slider)
// Замена глобальных S(), G(), C(), V(), SL(), CS(), TECH(), COL() из 04-state.js
// ============================================

import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type {
  CardSettings,
  ColorsSettings,
  ContentSettings,
  DeliverySettings,
  GeneralSettings,
  HomeSection,
  PasswordPolicy,
  Settings,
  SliderSettings,
  TechSettings,
  VisibilitySettings,
} from '@/types/models'


export const useSettingsStore = defineStore('settings', () => {
  // --- State: сырые секции ---
  const general = ref<GeneralSettings>({} as GeneralSettings)
  const content = ref<ContentSettings>({})
  const delivery = ref<DeliverySettings>({ deliveryOptions: [] })
  const colors = ref<ColorsSettings>({ primary: '#388e3c', accent: '#f59e0b' })
  const visibility = ref<VisibilitySettings>({})
  const slider = ref<SliderSettings>({})
  const cardSettings = ref<CardSettings>({})
  const tech = ref<TechSettings>({})
  const homeSections = ref<HomeSection[]>([])

  // --- Загрузка из bootstrap ---
  function load(s: Settings): void {
    general.value = (s.general || {}) as GeneralSettings
    content.value = s.content || {}
    delivery.value = s.delivery || { deliveryOptions: [] }
    colors.value = s.colors || { primary: '#388e3c', accent: '#f59e0b' }
    visibility.value = s.visibility || {}
    slider.value = s.slider || {}
    cardSettings.value = s.cardSettings || {}
    tech.value = s.tech || {}
    homeSections.value = s.homeSections || []
  }

  // --- Геттеры ---
  /** Парольная политика из tech-секций (с дефолтами, если поля не заданы). */
  const passwordPolicy = computed<PasswordPolicy>(() => {
    const t = tech.value as TechSettings & Record<string, unknown>
    const toInt = (v: unknown, d: number): number => {
      const n = Number(v)
      return Number.isFinite(n) && n > 0 ? Math.floor(n) : d
    }
    const toBool = (v: unknown, d: boolean): boolean =>
      v === undefined || v === null || v === '' ? d : v === true || v === 'true' || v === 1
    return {
      minLength: toInt(t.passwordMinLength, 8),
      maxLength: toInt(t.passwordMaxLength, 64),
      requireLower: toBool(t.passwordRequireLower, true),
      requireUpper: toBool(t.passwordRequireUpper, true),
      requireDigit: toBool(t.passwordRequireDigit, true),
      requireSpecial: toBool(t.passwordRequireSpecial, true),
      forbidSpaces: toBool(t.passwordForbidSpaces, true),
    }
  })

  /** Включён ли maintenance mode. */
  const isMaintenance = computed<boolean>(() => !!tech.value.maintenanceMode)

  /** Принимаются ли онлайн-заявки (если false — кнопки превращаются в «Позвонить»). */
  const ordersEnabled = computed<boolean>(() => tech.value.ordersEnabled !== false)

  /** Показывать ли блок «Рекомендуем» на главной. */
  const showRecommended = computed<boolean>(() => tech.value.showRecommended !== false)

  /** Заголовок блока «Рекомендуем». */
  const recommendedTitle = computed<string>(() => tech.value.recommendedTitle || 'Рекомендуем')

  /** Количество товаров в «Рекомендуем» (1–12). */
  const recommendedCount = computed<number>(() => {
    const n = Number(tech.value.recommendedCount)
    return Number.isFinite(n) && n >= 1 && n <= 12 ? Math.floor(n) : 4
  })

  /** Видимость конкретного раздела (topbar, subnav, hero, slider, b2b, ...). */
  function isVisible(key: keyof VisibilitySettings): boolean {
    return visibility.value[key] !== false
  }

  /** Показывать ли блок по его id из homeSections. */
  function homeSectionVisible(id: string): boolean {
    const s = homeSections.value.find(x => x.id === id)
    return s ? s.visible !== false : true
  }

  // --- CSS-переменные темы (для применения на :root) ---

  /**
   * Пересчитать CSS-переменные --green-* и --accent на основе colors.
   * Дублирует логику mix() из старого 04-state.js.
   */
  function applyTheme(): void {
    const p = /^#[0-9a-fA-F]{6}$/.test(colors.value.primary || '') ? colors.value.primary : '#388e3c'
    const a = /^#[0-9a-fA-F]{6}$/.test(colors.value.accent || '') ? colors.value.accent : '#f59e0b'

    const r = document.documentElement.style
    r.setProperty('--green-700', p)
    r.setProperty('--green-800', mix(p, '#000000', 0.18))
    r.setProperty('--green-900', mix(p, '#000000', 0.42))
    r.setProperty('--green-600', mix(p, '#ffffff', 0.12))
    r.setProperty('--green-100', mix(p, '#ffffff', 0.86))
    r.setProperty('--green-50', mix(p, '#ffffff', 0.94))
    r.setProperty('--accent', a)
  }

  /**
   * Применить настройки карточек (columns, thumbHeight, radius, цвета и т.д.).
   * Ставит CSS-переменные и классы на <body>.
   */
  function applyCardSettings(): void {
    const c = cardSettings.value
    const r = document.documentElement.style

    const cols = [2, 3, 4].includes(Number(c.columns)) ? Number(c.columns) : 3
    r.setProperty('--card-cols', String(cols))
    r.setProperty('--card-thumb-h', Math.max(100, Math.min(320, Number(c.thumbHeight) || 175)) + 'px')
    r.setProperty('--card-bg', /^#[0-9a-fA-F]{6}$/.test(c.bgColor || '') ? c.bgColor! : '#ffffff')
    r.setProperty('--card-border', /^#[0-9a-fA-F]{6}$/.test(c.borderColor || '') ? c.borderColor! : '#dfe6e2')
    r.setProperty('--card-price-color', /^#[0-9a-fA-F]{6}$/.test(c.priceColor || '') ? c.priceColor! : '#1b4332')
    r.setProperty('--card-radius', Math.max(0, Math.min(32, Number(c.radius) || 14)) + 'px')

    document.body.classList.toggle('hide-card-specs', c.showSpecs === false)
    document.body.classList.toggle('hide-card-badges', c.showBadge === false)
    document.body.classList.toggle('no-hover-lift', c.hoverLift === false)
  }

  /**
   * Применить tech-настройки: title, meta description, custom CSS, analytics.
   */
  function applyTechSettings(): void {
    const t = tech.value

    if (t.siteTitle) document.title = t.siteTitle

    let meta = document.querySelector('meta[name="description"]')
    if (!meta) {
      meta = document.createElement('meta')
      meta.setAttribute('name', 'description')
      document.head.appendChild(meta)
    }
    meta.setAttribute('content', t.metaDescription || '')

    let st = document.getElementById('customCssTag')
    if (!st) {
      st = document.createElement('style')
      st.id = 'customCssTag'
      document.head.appendChild(st)
    }
    st.textContent = t.customCss || ''

        // Favicon (динамическая смена)
    let fav = document.querySelector('link[rel="icon"]') as HTMLLinkElement | null
    if (!fav) {
      fav = document.createElement('link')
      fav.rel = 'icon'
      document.head.appendChild(fav)
    }
    fav.href = t.faviconUrl || '/images/favicon.png?v=1'

    const ac = document.getElementById('analyticsContainer')
    if (ac && t.analyticsCode) {
      ac.innerHTML = ''
      try {
        ac.appendChild(document.createRange().createContextualFragment(t.analyticsCode))
      } catch {
        ac.textContent = t.analyticsCode
      }
    }
  }

  return {
    // state (refs)
    general, content, delivery, colors, visibility, slider, cardSettings, tech, homeSections,
    // getters
    isMaintenance, ordersEnabled, showRecommended, recommendedTitle, recommendedCount, passwordPolicy,
    isVisible, homeSectionVisible,
    // actions
    load, applyTheme, applyCardSettings, applyTechSettings,
  }
})

// --- Утилита смешивания цветов (hex) ---
function hexToRgb(h: string): { r: number; g: number; b: number } {
  h = String(h).replace('#', '')
  if (h.length === 3) h = h.split('').map(c => c + c).join('')
  const n = parseInt(h, 16)
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 }
}

function mix(c1: string, c2: string, w: number): string {
  const a = hexToRgb(c1)
  const b = hexToRgb(c2)
  w = Math.max(0, Math.min(1, w))
  const r = Math.round(a.r * (1 - w) + b.r * w)
  const g = Math.round(a.g * (1 - w) + b.g * w)
  const bl = Math.round(a.b * (1 - w) + b.b * w)
  return '#' + [r, g, bl].map(x => x.toString(16).padStart(2, '0')).join('')
}
