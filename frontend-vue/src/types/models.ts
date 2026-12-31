// ============================================
// Типы данных, соответствующие ответам бэкенда
// (backend/src/types/index.ts)
// ============================================

export interface User {
  id: number
  login: string
  name: string
  role: 'admin' | 'superadmin' | string
  role_id: number | null
  active: number | boolean
  token_version?: number
  email?: string | null
  last_login?: string | null
  last_ip?: string | null
  created_at?: string
  must_change_password?: number
}

export interface Category {
  id: string
  name: string
  slug: string | null
  seo_title?: string | null
  seo_description?: string | null
  description?: string | null
  parent_id?: string | null
  icon?: string | null
  enabled: number | boolean
  sort_order: number
}

export interface Product {
  id: string
  title: string
  category_id: string
  price: number | null
  unit: string
  roll: string
  density: string
  width: string
  badge: string
  specs: string[]
  description: string
  image: string | null
  image_alt?: string | null
  art: string
  in_stock: boolean | number
  recommended: boolean | number
  sort_order: number
  slug: string | null
  sku: string | null
  status: 'draft' | 'published'
  seo_title?: string | null
  seo_description?: string | null
  gallery?: string[]
  created_at?: string
  updated_at?: string
}

export interface Slide {
  id: string
  title: string
  caption: string
  link: string
  image: string | null
  art: string
  active: number | boolean
  sort_order: number
  badge?: string | null
  cta1_text?: string | null
  cta1_link?: string | null
  cta2_text?: string | null
  cta2_action?: string | null
  image_alt?: string | null
  start_at?: string | null
  end_at?: string | null
}

export interface Page {
  id: string
  slug: string
  title: string
  content: string
  seo_title?: string | null
  seo_description?: string | null
  active: number | boolean
  sort_order: number
  created_at?: string
  updated_at?: string
}

export interface Notice {
  id: string
  title: string | null
  text: string
  right_text: string | null
  slot: 'topbar-bottom' | 'header-bottom' | 'footer-top' | string
  pages: 'all' | 'home' | 'catalog' | 'product' | 'page' | string
  bg_color: string
  text_color: string
  border_color: string | null
  font_weight: string
  font_size: number
  link_text: string | null
  link_url: string | null
  enabled: number | boolean
  sort_order: number
  starts_at: string | null
  ends_at: string | null
  created_at?: string
  updated_at?: string
}

export interface OrderItem {
  id: string
  title: string
  unit?: string
  qty: number
  price: number | null
}

export interface Order {
  id: number
  order_num: string
  company: string | null
  contact: string
  phone: string | null
  email: string | null
  delivery: string | null
  items: OrderItem[]
  items_corrupted?: boolean
  total: number
  status: 'new' | 'processing' | 'invoice' | 'shipped' | 'cancelled'
  admin_comment?: string | null
  manager_id?: number | null
  created_at: string
  updated_at?: string
}

export interface Role {
  id: number
  slug: string
  name: string
  is_system: number | boolean
  sort_order: number
  permissions?: string[]
}

export interface Permission {
  perm_key: string
  label: string
  group_name: string
  sort_order: number
}

export interface MediaItem {
  id: string
  filename: string
  url: string
  original_name: string
  mime: string
  size: number
  width: number
  height: number
  alt: string | null
  uploaded_by: number | null
  created_at: string
}

// ============================================
// Настройки (структура из seed.ts)
// ============================================

export interface GeneralSettings {
  brandName: string
  domain: string
  legalName: string
  address: string
  fullAddress: string
  hours: string
  vatNote: string
  email: string
  phone: string
  phone2: string
  priceListLabel: string
  requisites: { ogrn: string; inn: string; kpp: string }
  footerBottomLeft: string
  footerBottomRight: string
}

export interface B2BItem {
  icon: string
  title: string
  desc: string
}

export interface ContentSettings {
  rateNotice?: string
  rateNoticeRight?: string
  heroTag?: string
  heroTitle?: string
  heroSubtitle?: string
  heroFeatures?: string[]
  heroBtn1?: string
  heroBtn2?: string
  rfqTitle?: string
  rfqSubtitle?: string
  rfqOptions?: string[]
  b2bItems?: B2BItem[]
}

export interface DeliverySettings {
  deliveryOptions: string[]
}

export interface ColorsSettings {
  primary: string
  accent: string
}

export interface VisibilitySettings {
  topbar?: boolean
  rateNotice?: boolean
  subnav?: boolean
  slider?: boolean
  hero?: boolean
  rfq?: boolean
  b2b?: boolean
  sidebarCard?: boolean
  footer?: boolean
}

export interface SliderSettings {
  autoplay?: boolean
  interval?: number
  height?: number
  effect?: 'fade' | 'slide'
  showArrows?: boolean
  showDots?: boolean
}

export interface CardSettings {
  columns?: number
  thumbHeight?: number
  bgColor?: string
  borderColor?: string
  priceColor?: string
  radius?: number
  showSpecs?: boolean
  showBadge?: boolean
  hoverLift?: boolean
}

export interface SeoSettings {
  siteTitle?: string
  metaDescription?: string
  ogImage?: string
  sitemapEnabled?: boolean
  robotsEnabled?: boolean
}

export interface SmtpSettings {
  host: string
  port: number
  user: string
  pass: string
  from: string
  to: string
}

export interface TelegramSettings {
  token: string
  chatId: string
}

export interface TechSettings {
  siteTitle?: string
  metaDescription?: string
  customCss?: string
  analyticsCode?: string
  maintenanceMode?: boolean
  maintenanceText?: string
  showRecommended?: boolean
  ordersEnabled?: boolean
  recommendedTitle?: string
  recommendedCount?: number
  smtp?: SmtpSettings
  telegram?: TelegramSettings
  logoUrl?: string
  faviconUrl?: string
  vatRate?: number
  currency?: string
  uploadMaxMb?: number
  rateLimitLoginAttempts?: number
  maintenanceWhitelistIPs?: string[]
  // Парольная политика
  passwordMinLength?: number
  passwordMaxLength?: number
  passwordRequireLower?: boolean
  passwordRequireUpper?: boolean
  passwordRequireDigit?: boolean
  passwordRequireSpecial?: boolean
  passwordForbidSpaces?: boolean
  // Сессии и имперсонация
  impersonationMode?: 'off' | 'admin' | 'all_admins'
  idleTimeoutMinutes?: number
  seo?: SeoSettings
  // Шапка отчётов Excel / PDF
  exportHeaderEnabled?: boolean
  exportHeaderText?: string
  exportHeaderAlign?: 'left' | 'center' | 'right'
}

export interface PasswordPolicy {
  minLength: number
  maxLength: number
  requireLower: boolean
  requireUpper: boolean
  requireDigit: boolean
  requireSpecial: boolean
  forbidSpaces: boolean
}


export interface HomeSection {
  id: string
  visible: boolean
}

export interface Settings {
  general?: GeneralSettings
  content?: ContentSettings
  delivery?: DeliverySettings
  colors?: ColorsSettings
  visibility?: VisibilitySettings
  slider?: SliderSettings
  cardSettings?: CardSettings
  homeSections?: HomeSection[]
  tech?: TechSettings
  seo?: SeoSettings
}

export interface BootstrapResponse {
  settings: Settings
  categories: Category[]
  products: Product[]
  slides: Slide[]
  pages: Array<Pick<Page, 'id' | 'slug' | 'title' | 'sort_order'>>
  notices: Notice[]
}

// ============================================
// Локальные (не бэкенд) типы
// ============================================

export interface CartItem {
  id: string
  qty: number
}

export interface LoginResponse {
  token: string
  user: Pick<User, 'id' | 'login' | 'name' | 'role' | 'must_change_password'>
  permissions: string[] | null
  needPasswordChange?: boolean
}


export interface ProductPublicResponse {
  product: Product
  related: Product[]
}
