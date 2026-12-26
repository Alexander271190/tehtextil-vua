// ============================================
// Утилиты для работы со slug и ссылками
// ============================================

import { copyToClipboard } from './format'

/**
 * Копировать абсолютную ссылку на товар в буфер обмена.
 * Возвращает true при успехе.
 */
export async function copyProductLink(slug: string | null | undefined): Promise<boolean> {
  if (!slug) return false
  const url = `${location.origin}/tovar/${slug}`
  return copyToClipboard(url)
}

/**
 * Копировать абсолютную ссылку на категорию.
 */
export async function copyCategoryLink(slug: string | null | undefined): Promise<boolean> {
  if (!slug) return false
  const url = `${location.origin}/katalog/${slug}`
  return copyToClipboard(url)
}

/**
 * Копировать абсолютную ссылку на статическую страницу.
 */
export async function copyPageLink(slug: string | null | undefined): Promise<boolean> {
  if (!slug) return false
  const url = `${location.origin}/p/${slug}`
  return copyToClipboard(url)
}

/**
 * Построить URL каталога: с категорией или без.
 */
export function catalogUrl(categorySlug?: string | null): string {
  return categorySlug ? `/katalog/${categorySlug}` : '/katalog'
}
