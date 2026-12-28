// ============================================
// Утилиты форматирования и мелкие хелперы
// Перенос из frontend/js/02-utils.js + новые для TS
// ============================================

/**
 * Экранирование HTML-спецсимволов.
 * Используется при вставке пользовательских строк в шаблоны (v-html, атрибуты).
 */
export function esc(s: unknown): string {
  return String(s ?? '').replace(/[&<>"']/g, c => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as Record<string, string>
  )[c] || c)
}

/**
 * Форматирование цены: 11650 → "11 650".
 */
export function formatPrice(n: number | string | null | undefined, currency?: string): string {
  const num = Number(n)
  if (!Number.isFinite(num)) return currency ? `0 ${currency}` : '0'
  const s = num.toLocaleString('ru-RU')
  return currency ? `${s} ${currency}` : s
}
/**
 * Форматирование даты в локальном формате.
 * ВАЖНО: сервер хранит время в UTC (timezone: 'Z' в pool.ts).
 * Возвращает строку 'YYYY-MM-DD HH:MM:SS' → парсим как UTC → локальное время.
 */
export function formatDate(d: string | Date | null | undefined): string {
  if (!d) return '—'
  try {
    const date = typeof d === 'string'
      ? new Date(d.includes(' ') && !d.includes('T') ? d.replace(' ', 'T') + 'Z' : d)
      : d
    if (isNaN(date.getTime())) return '—'
    return date.toLocaleString('ru-RU')
  } catch {
    return '—'
  }
}

/**
 * Есть ли у товара числовая цена.
 * null / undefined / '' → false.
 */
export function hasPrice(p: { price: number | string | null | undefined }): boolean {
  if (p.price === null || p.price === undefined || p.price === '') return false
  return !isNaN(Number(p.price))
}

/**
 * Генерация уникального id на клиенте (для временных объектов).
 */
export function uid(prefix = 'id'): string {
  return prefix + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
}

/**
 * Разбиение многострочного текста на массив строк (для textarea в админке).
 */
export function lines(t: string | null | undefined): string[] {
  return String(t || '').split('\n').map(x => x.trim()).filter(Boolean)
}

/**
 * Телефонный href: "+7 (391) 213-18-26" → "tel:+73912131826".
 */
export function telHref(p: string | null | undefined): string {
  return 'tel:' + String(p || '').replace(/[^\d+]/g, '')
}

/**
 * Debounce — откладывает выполнение fn на ms миллисекунд.
 */
export function debounce<T extends (...args: any[]) => any>(fn: T, ms = 250): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout> | null = null
  return (...args: Parameters<T>) => {
    if (timer) clearTimeout(timer)
    timer = setTimeout(() => fn(...args), ms)
  }
}

/**
 * Копирование текста в буфер обмена. Возвращает true при успехе.
 */
export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
    // Fallback для http:// (не secure context)
    const ta = document.createElement('textarea')
    ta.value = text
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    document.body.removeChild(ta)
    return ok
  } catch {
    return false
  }
}
