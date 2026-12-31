import { downloadFile } from '@/utils/download'
import { buildHeaderHtml } from '@/utils/header'
import { esc, formatDate, formatPrice, hasPrice } from '@/utils/format'
import type { Order, Product, User, Settings } from '@/types/models'

const todayStr = () => new Date().toISOString().slice(0, 10)
const todayRu = () => new Date().toLocaleDateString('ru-RU')

// ─── ORDERS ─────────────────────────────────────────────

function buildOrdersData(items: Order[], user: User | null) {
  const headers = ['№', 'Дата', 'Контакт', 'Организация', 'Телефон', 'Email', 'Статус', 'Сумма']
  const statusLabels: Record<string, string> = {
    new: 'Новая', processing: 'В работе', invoice: 'Счёт выставлен',
    shipped: 'Отгружено', cancelled: 'Отменена',
  }
  const rows = items.map((o) => ({
    '№': o.order_num,
    'Дата': formatDate(o.created_at),
    'Контакт': o.contact || '',
    'Организация': o.company || '',
    'Телефон': o.phone || '',
    'Email': o.email || '',
    'Статус': statusLabels[o.status] || o.status,
    'Сумма': String(o.total ?? ''),
  }))
  const meta = {
    title: 'Реестр заявок',
    date: todayRu(),
    recordCount: items.length,
    user: user?.name || '',
    userPosition: 'Менеджер',
  }
  return { headers, rows, meta }
}

export async function exportOrdersXlsx(items: Order[], user: User | null): Promise<void> {
  const { headers, rows, meta } = buildOrdersData(items, user)
  await downloadFile(
    '/api/export/xlsx',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'orders', meta, headers, rows }),
    },
    `orders_${todayStr()}.xlsx`
  )
}

export async function exportOrdersPdf(
  items: Order[],
  user: User | null,
  tech: Record<string, any> | null
): Promise<void> {
  const { headers, rows } = buildOrdersData(items, user)

  const headerCells = headers.map((h) => `<th>${esc(h)}</th>`).join('')
  const bodyRows = rows
    .map((row) => `<tr>${headers.map((h) => `<td>${esc(row[h as keyof typeof row] ?? '')}</td>`).join('')}</tr>`)
    .join('')

  const win = window.open('', '_blank')
  if (!win) throw new Error('Разрешите всплывающие окна')

  win.document.write(`<!DOCTYPE html><html lang="ru"><head><meta charset="UTF-8">
<title>Реестр заявок</title>
<style>
@page { size: A4 landscape; margin: 12mm 8mm; }
* { box-sizing: border-box; }
body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 9pt; color: #1a1a2e; margin: 0; }
h1 { font-size: 14pt; margin: 0 0 4px; text-align: center; }
table { width: 100%; border-collapse: collapse; font-size: 8pt; border: 1.5px solid #1e293b; }
th { background: #1e293b; color: #fff; padding: 6px 5px; text-align: left; font-size: 7.5pt; text-transform: uppercase; border: 1px solid #1e293b; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
td { padding: 5px; border: 0.5px solid #94a3b8; vertical-align: top; }
tbody tr:nth-child(even) td { background: #f8fafc; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.footer { margin-top: 40px; font-size: 8pt; display: flex; justify-content: space-between; padding-bottom: 24px; page-break-inside: avoid; }
tr { page-break-inside: avoid; }
thead { display: table-header-group; }
</style></head><body>
${buildHeaderHtml(tech)}
<h1>Реестр заявок</h1>
<table><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table>
<div class="footer">
  <div>Документ сформировал: <b>Менеджер, ${esc(user?.name || '')}</b><br>Дата: <b>${todayRu()}</b> · Записей: <b>${items.length}</b></div>
  <div>Подпись: _______________</div>
</div>
</body></html>`)
  win.document.close()
  win.document.title = 'Реестр заявок'
  win.focus()
  setTimeout(() => { try { win.print() } catch { /* ok */ } }, 300)
}

// ─── PRODUCTS ───────────────────────────────────────────

function buildProductsData(
  products: Product[],
  categories: Array<{ id: string; name: string }>,
  user: User | null
) {
  const catMap: Record<string, string> = {}
  for (const c of categories) catMap[c.id] = c.name

  const headers = ['Артикул', 'Наименование', 'Категория', 'Цена', 'Ед.', 'Наличие', 'Статус']
  const rows = products.map((p) => ({
    'Артикул': p.sku || p.id,
    'Наименование': p.title,
    'Категория': catMap[p.category_id] || '—',
    'Цена': hasPrice(p) ? formatPrice(p.price!) : 'по запросу',
    'Ед.': p.unit || '',
    'Наличие': p.in_stock ? 'в наличии' : 'под заказ',
    'Статус': p.status === 'published' ? 'опубликован' : 'черновик',
  }))
  const meta = {
    title: 'Реестр товаров',
    date: todayRu(),
    recordCount: products.length,
    user: user?.name || '',
    userPosition: 'Менеджер',
  }
  return { headers, rows, meta }
}

export async function exportProductsXlsx(
  products: Product[],
  categories: Array<{ id: string; name: string }>,
  user: User | null
): Promise<void> {
  const { headers, rows, meta } = buildProductsData(products, categories, user)
  await downloadFile(
    '/api/export/xlsx',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ mode: 'products', meta, headers, rows }),
    },
    `products_${todayStr()}.xlsx`
  )
}

export async function exportProductsPdf(
  products: Product[],
  categories: Array<{ id: string; name: string }>,
  user: User | null,
  tech: Record<string, any> | null
): Promise<void> {
  const { headers, rows } = buildProductsData(products, categories, user)

  const headerCells = headers.map((h) => `<th>${esc(h)}</th>`).join('')
  const bodyRows = rows
    .map((row) => `<tr>${headers.map((h) => `<td>${esc(row[h as keyof typeof row] ?? '')}</td>`).join('')}</tr>`)
    .join('')

  const win = window.open('', '_blank')
  if (!win) throw new Error('Разрешите всплывающие окна')

  win.document.write(`<!DOCTYPE html><html lang="ru"><head><meta charset="UTF-8">
<title>Реестр товаров</title>
<style>
@page { size: A4 landscape; margin: 12mm 8mm; }
* { box-sizing: border-box; }
body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 9pt; color: #1a1a2e; margin: 0; }
h1 { font-size: 14pt; margin: 0 0 4px; text-align: center; }
table { width: 100%; border-collapse: collapse; font-size: 8pt; border: 1.5px solid #1e293b; }
th { background: #1e293b; color: #fff; padding: 6px 5px; text-align: left; font-size: 7.5pt; text-transform: uppercase; border: 1px solid #1e293b; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
td { padding: 5px; border: 0.5px solid #94a3b8; vertical-align: top; }
tbody tr:nth-child(even) td { background: #f8fafc; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.footer { margin-top: 40px; font-size: 8pt; display: flex; justify-content: space-between; padding-bottom: 24px; page-break-inside: avoid; }
tr { page-break-inside: avoid; }
thead { display: table-header-group; }
</style></head><body>
${buildHeaderHtml(tech)}
<h1>Реестр товаров</h1>
<table><thead><tr>${headerCells}</tr></thead><tbody>${bodyRows}</tbody></table>
<div class="footer">
  <div>Документ сформировал: <b>Менеджер, ${esc(user?.name || '')}</b><br>Дата: <b>${todayRu()}</b> · Записей: <b>${products.length}</b></div>
  <div>Подпись: _______________</div>
</div>
</body></html>`)
  win.document.close()
  win.document.title = 'Реестр товаров'
  win.focus()
  setTimeout(() => { try { win.print() } catch { /* ok */ } }, 300)
}
