// ============================================
// Константы фронта
// Перенос из старого frontend/js/00-constants.js и 01-config.js
// ============================================

// SVG-иллюстрации для товаров без фото
export const ART_SVG: Record<string, string> = {
  greenRoll: '<svg viewBox="0 0 180 140" fill="none"><rect x="20" y="42" width="120" height="60" rx="14" fill="#4f6b53" stroke="#2f4533" stroke-width="2"/><ellipse cx="140" cy="72" rx="18" ry="30" fill="#6d8b71" stroke="#2f4533" stroke-width="2"/><ellipse cx="140" cy="72" rx="10" ry="17" fill="#3a523e"/><path d="M28 52h92" stroke="#85a389" stroke-width="2" stroke-dasharray="6 4"/><rect x="22" y="102" width="90" height="8" rx="4" fill="#e2e8e3"/></svg>',
  whiteFold: '<svg viewBox="0 0 180 140" fill="none"><path d="M30 48 L130 38 L152 78 L52 90 Z" fill="#f8faf9" stroke="#b7c4bc" stroke-width="2"/><path d="M30 48 L52 90 L52 106 L30 64 Z" fill="#e4ebe6" stroke="#b7c4bc" stroke-width="2"/><path d="M52 90 L152 78 L152 94 L52 106 Z" fill="#d8e2dc" stroke="#b7c4bc" stroke-width="2"/></svg>',
  waffleRoll: '<svg viewBox="0 0 180 140" fill="none"><rect x="28" y="46" width="110" height="48" rx="10" fill="#f7faf8" stroke="#b8c8be" stroke-width="2"/><ellipse cx="138" cy="70" rx="16" ry="24" fill="#fff" stroke="#b8c8be" stroke-width="2"/><ellipse cx="138" cy="70" rx="8" ry="12" fill="#e6eee9"/></svg>',
  greyRoll: '<svg viewBox="0 0 180 140" fill="none"><rect x="24" y="44" width="112" height="52" rx="12" fill="#aeb7b1" stroke="#7d8780" stroke-width="2"/><ellipse cx="136" cy="70" rx="16" ry="26" fill="#cdd4cf" stroke="#7d8780" stroke-width="2"/><ellipse cx="136" cy="70" rx="8" ry="14" fill="#8d9790"/></svg>',
  gauzeRoll: '<svg viewBox="0 0 180 140" fill="none"><rect x="32" y="42" width="102" height="56" rx="14" fill="#fff" stroke="#c2d1c8" stroke-width="2"/><ellipse cx="134" cy="70" rx="18" ry="28" fill="#f3f8f5" stroke="#c2d1c8" stroke-width="2"/><ellipse cx="134" cy="70" rx="10" ry="16" fill="#d5e2da"/></svg>',
  ragPile: '<svg viewBox="0 0 180 140" fill="none"><rect x="32" y="72" width="116" height="44" rx="8" fill="#d9e0dc" stroke="#9aa8a0" stroke-width="2"/><path d="M40 72 C55 44, 85 48, 95 70 C108 46, 132 52, 140 72" fill="#c4cfc9" stroke="#85958c" stroke-width="2"/></svg>',
  broom: '<svg viewBox="0 0 180 140" fill="none"><line x1="45" y1="32" x2="118" y2="78" stroke="#8d6e4b" stroke-width="5" stroke-linecap="round"/><path d="M98 72 L152 96 L138 118 L82 86 Z" fill="#b88a44" stroke="#7a5823" stroke-width="2"/></svg>',
  gloves: '<svg viewBox="0 0 180 140" fill="none"><path d="M52 94 V52 a8 8 0 0 1 16 0 v18 V42 a8 8 0 0 1 16 0 v28 V46 a8 8 0 0 1 16 0 v24 V56 a8 8 0 0 1 16 0 v38 c0 14-10 24-26 24H74 c-13 0-22-10-22-24z" fill="#f3f6f4" stroke="#9fb0a6" stroke-width="2.2"/></svg>'
}

// Фоны для слайдов без картинок (CSS-градиенты)
export const SLIDE_ARTS: Record<string, string> = {
  cottonField: 'linear-gradient(135deg,#d8ecc2,#88ba79)',
  cottonClose: 'linear-gradient(135deg,#f0f8e8,#a8c99a)',
  fabricRolls: 'linear-gradient(135deg,#f6f2e8,#d4c9b6)',
  warehouse: 'linear-gradient(135deg,#eef3ee,#a8bca9)'
}

// Подписи для выпадающего списка в админке (слайдер)
export const SLIDE_ART_LABELS: Record<string, string> = {
  cottonField: 'Хлопковое поле',
  cottonClose: 'Хлопок крупно',
  fabricRolls: 'Рулоны ткани',
  warehouse: 'Склад'
}

// Разделы админки
export interface AdminSection {
  id: string
  label: string
  icon: string
  perm: string
}

export const ADMIN_SECTIONS: AdminSection[] = [
  { id: 'products',   label: 'Товары',       icon: '📦', perm: 'products.view' },
  { id: 'categories', label: 'Категории',    icon: '🏷️', perm: 'categories.edit' },
  { id: 'slider',     label: 'Слайдер',      icon: '🖼️', perm: 'slider.edit' },
  { id: 'notices',    label: 'Плашки',       icon: '📢', perm: 'content.edit' },
  { id: 'content',    label: 'Контент',      icon: '✏️', perm: 'content.edit' },
  { id: 'orders',     label: 'Заявки',       icon: '📋', perm: 'orders.view' },
  { id: 'pages',      label: 'Страницы',     icon: '📄', perm: 'pages.edit' },
  { id: 'media',      label: 'Медиа',        icon: '🖼',  perm: 'media.manage' },
  { id: 'cards',      label: 'Карточки',     icon: '🎴', perm: 'settings.design' },
  { id: 'appearance', label: 'Внешний вид',  icon: '🎨', perm: 'settings.design' },
  { id: 'general',    label: 'Общие',        icon: '⚙️', perm: 'settings.general' },
  { id: 'tech',       label: 'Технические',  icon: '🛠️', perm: 'settings.tech' },
  { id: 'roles',      label: 'Роли и права', icon: '🔐', perm: 'users.manage' },
  { id: 'users',      label: 'Пользователи', icon: '👥', perm: 'users.manage' },
  { id: 'backup',     label: 'Бэкапы',       icon: '💾', perm: 'backup.manage' },
  { id: 'logs',       label: 'Журнал',       icon: '📜', perm: 'logs.view' }
]

// Статусы заявок
export const ORDER_STATUS_LABELS: Record<string, string> = {
  new: 'Новая',
  processing: 'В работе',
  invoice: 'Счёт выставлен',
  shipped: 'Отгружено',
  cancelled: 'Отменена'
}

// Слоты плашек
export const NOTICE_SLOT_LABELS: Record<string, string> = {
  'topbar-bottom': 'Под шапкой контактов',
  'header-bottom': 'Под меню',
  'footer-top': 'Над подвалом'
}

// Страницы показа плашек
export const NOTICE_PAGE_LABELS: Record<string, string> = {
  all: 'Все страницы',
  home: 'Главная',
  catalog: 'Каталог',
  product: 'Страница товара',
  page: 'Статическая страница'
}

// Пресеты оформления плашек (для админки)
export const NOTICE_PRESETS = {
  info:    { bg: '#e3f2fd', text: '#1565c0', border: '#bbdefb' },
  warning: { bg: '#fff8e6', text: '#6b4e00', border: '#f3dfb0' },
  danger:  { bg: '#ffffff', text: '#c62828', border: '#f2b8b5' },
  success: { bg: '#e8f5e9', text: '#2d6a4f', border: '#a5d6a7' }
} as const
