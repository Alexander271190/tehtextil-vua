import * as db from '../db'

const MAP: Record<string, string> = {
  а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh', з: 'z', и: 'i', й: 'y',
  к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f',
  х: 'h', ц: 'c', ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
}

const ALLOWED_TABLES = new Set(['products', 'categories', 'pages', 'slides'])

export function transliterate(str: string): string {
  return String(str || '').toLowerCase().split('').map(ch => MAP[ch] ?? ch).join('')
}

export function slugify(str: string): string {
  return transliterate(str).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 140)
}

export async function uniqueSlug(
  table: string,
  base: string,
  excludeId: string | number | null = null
): Promise<string> {
  if (!ALLOWED_TABLES.has(table)) throw new Error(`slug: invalid table ${table}`)
  const root = slugify(base) || 'item'
  let candidate = root
  let i = 1
  while (true) {
    const rows = excludeId
      ? await db.queryRows<{ '1': number }>(`SELECT 1 FROM \`${table}\` WHERE slug=? AND id<>?`, [candidate, excludeId])
      : await db.queryRows<{ '1': number }>(`SELECT 1 FROM \`${table}\` WHERE slug=?`, [candidate])
    if (!rows.length) return candidate
    candidate = root + '-' + (++i)
  }
}
