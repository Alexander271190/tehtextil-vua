import { useCatalogStore } from '@/stores/catalog'
import { hasPrice, formatPrice } from './format'

export function downloadPriceList(): void {
  const catalog = useCatalogStore()
  const rows: string[][] = [['Категория', 'Наименование', 'Фасовка', 'Плотность', 'Цена, ₽', 'Ед.']]
  for (const p of catalog.products) {
    rows.push([
      catalog.categoryName(p.category_id),
      p.title,
      p.roll || '',
      p.density || '',
      hasPrice(p) ? formatPrice(p.price!) : 'По запросу',
      p.unit || '',
    ])
  }
  const csv = '\uFEFF' + rows.map(r =>
    r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(';')
  ).join('\n')
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'price-list-tehtextil.csv'
  a.click()
  URL.revokeObjectURL(url)
}
