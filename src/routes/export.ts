import { Router, type Request, type Response, type NextFunction } from 'express'
import ExcelJS from 'exceljs'
import { authenticate } from '../middleware/auth'
import { getAllSettings } from '../utils/settings-cache'
import { logAction } from '../utils/audit'

const r = Router()
r.use(authenticate)

interface ExportBody {
  mode?: 'orders' | 'products'
  meta?: {
    title?: string
    date?: string
    recordCount?: number
    user?: string
    userPosition?: string
  }
  headers?: string[]
  rows?: Record<string, any>[]
}

/**
 * POST /api/export/xlsx
 * Body: { mode, meta, headers, rows }
 *   mode: 'orders' | 'products'
 *   meta: { title, date, recordCount, user, userPosition }
 *   headers: ['№', 'Дата', ...] — порядок колонок
 *   rows: [{ '№': '1', 'Дата': '...', ... }, ...]
 */
r.post('/xlsx', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const body = (req.body || {}) as ExportBody
    const { mode, meta, headers, rows } = body

    // ─── Валидация ───
    if (mode !== 'orders' && mode !== 'products') {
      res.status(400).json({ error: 'Неверный тип отчёта', code: 'invalid_export_mode' })
      return
    }
    if (!Array.isArray(headers) || headers.length === 0 || headers.length > 50) {
      res.status(400).json({ error: 'Неверные заголовки таблицы', code: 'invalid_headers' })
      return
    }
    if (!Array.isArray(rows)) {
      res.status(400).json({ error: 'Неверные строки таблицы', code: 'invalid_rows' })
      return
    }
    if (rows.length > 10000) {
      res.status(400).json({ error: 'Слишком много строк (макс 10000)', code: 'invalid_rows' })
      return
    }

    // ─── Права по mode ───
    const needPerm = mode === 'orders' ? 'orders.export' : 'products.export'
    if (req.user!.role !== 'superadmin' && !(req.permissions && req.permissions.has(needPerm))) {
      res.status(403).json({ error: 'Недостаточно прав', code: 'forbidden' })
      return
    }

    // ─── Шапка из настроек (tech.exportHeader*) ───
    const settings = await getAllSettings()
    const tech = (settings.tech || {}) as Record<string, any>
    const headerEnabled = !!tech.exportHeaderEnabled
    const headerText = String(tech.exportHeaderText || '')
    const headerAlign = String(tech.exportHeaderAlign || 'left') as 'left' | 'center' | 'right'

    // ─── ExcelJS ───
    const workbook = new ExcelJS.Workbook()
    workbook.creator = meta?.user || 'ТехТекстиль'
    workbook.created = new Date()

    const sheet = workbook.addWorksheet('Данные')
    const COLS = Math.max(headers.length, 1)

    // 1. Шапка документа (многострочная из tech.exportHeaderText)
    if (headerEnabled && headerText.trim()) {
      const lines = headerText.split('\n').map((l) => l.trim()).filter(Boolean)
      lines.forEach((line, idx) => {
        const row = sheet.addRow([line])
        sheet.mergeCells(row.number, 1, row.number, COLS)
        const cell = row.getCell(1)
        cell.font = { bold: idx === 0, size: idx === 0 ? 12 : 10, color: { argb: 'FF000000' } }
        cell.alignment = { horizontal: headerAlign, vertical: 'middle' }
      })
      sheet.addRow([]) // отступ после шапки
    }

    // 2. Заголовок документа (по центру, жирный)
    const docTitle = (meta && meta.title) || (mode === 'orders' ? 'Реестр заявок' : 'Реестр товаров')
    const titleRow = sheet.addRow([docTitle])
    sheet.mergeCells(titleRow.number, 1, titleRow.number, COLS)
    const titleCell = titleRow.getCell(1)
    titleCell.font = { size: 14, bold: true, color: { argb: 'FF1E293B' } }
    titleCell.alignment = { horizontal: 'center', vertical: 'middle' }
    titleRow.height = 22

    sheet.addRow([]) // отступ перед таблицей

    // 3. Строка заголовков таблицы
    const headerRow = sheet.addRow(headers)
    headerRow.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFFFF' }, size: 10 }
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } }
      cell.alignment = { vertical: 'middle', horizontal: 'left', wrapText: true }
      cell.border = {
        top:    { style: 'thin', color: { argb: 'FF334155' } },
        left:   { style: 'thin', color: { argb: 'FF334155' } },
        bottom: { style: 'thin', color: { argb: 'FF334155' } },
        right:  { style: 'thin', color: { argb: 'FF334155' } },
      }
    })
    headerRow.height = 22

    // 4. Данные (зебра: чётные строки — светлый фон)
    let lastDataRow: ExcelJS.Row | null = null
    rows.forEach((row, idx) => {
      const r = sheet.addRow(headers.map((h) => row[h] ?? ''))
      r.height = 22
      r.eachCell((cell) => {
        cell.alignment = { vertical: 'middle', wrapText: true }
        cell.font = { size: 10 }
        cell.border = {
          top:    { style: 'thin', color: { argb: 'FFE2E8F0' } },
          left:   { style: 'thin', color: { argb: 'FFE2E8F0' } },
          bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } },
          right:  { style: 'thin', color: { argb: 'FFE2E8F0' } },
        }
        if (idx % 2 === 1) {
          cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF8FAFC' } }
        }
      })
      lastDataRow = r
    })

    // 5. Футер (только если есть meta с данными)
    if (meta) {
      const spacer = sheet.addRow([])
      spacer.height = 40

      const footerRow1 = sheet.addRow([])
      footerRow1.height = 20
      const footerRow2 = sheet.addRow([])
      footerRow2.height = 20

      const userText = `Документ сформировал: ${(meta.userPosition || '').trim()}, ${(meta.user || '').trim()}`.replace(/^, /, '').replace(/, $/, '')

      let metaText = ''
      if (meta.date) metaText += `Дата: ${meta.date}`
      if (meta.recordCount != null) metaText += `${metaText ? ' · ' : ''}Записей: ${meta.recordCount}`

      const signText = 'Подпись: _______________'

      if (COLS >= 2) {
        const midCol = Math.ceil(COLS / 2)

        sheet.mergeCells(footerRow1.number, 1, footerRow1.number, midCol)
        const leftCell1 = footerRow1.getCell(1)
        leftCell1.value = userText
        leftCell1.font = { size: 10, bold: true, color: { argb: 'FF1E293B' } }
        leftCell1.alignment = { horizontal: 'left', vertical: 'middle' }

        if (midCol + 1 <= COLS) {
          sheet.mergeCells(footerRow1.number, midCol + 1, footerRow1.number, COLS)
          const rightCell = footerRow1.getCell(midCol + 1)
          rightCell.value = signText
          rightCell.font = { size: 10 }
          rightCell.alignment = { horizontal: 'right', vertical: 'middle' }
        }

        if (metaText) {
          sheet.mergeCells(footerRow2.number, 1, footerRow2.number, COLS)
          const leftCell2 = footerRow2.getCell(1)
          leftCell2.value = metaText
          leftCell2.font = { size: 9, color: { argb: 'FF64748B' } }
          leftCell2.alignment = { horizontal: 'left', vertical: 'middle' }
        }
      } else {
        const cell = footerRow1.getCell(1)
        cell.value = `${userText}\n${metaText}\n\n${signText}`
        cell.font = { size: 10, bold: true, color: { argb: 'FF1E293B' } }
        cell.alignment = { horizontal: 'left', vertical: 'middle', wrapText: true }
      }

      // Разрыв страницы для больших таблиц
      if (lastDataRow && rows.length > 40) {
        (lastDataRow as ExcelJS.Row).addPageBreak()
      }
    }

    // 6. Автоширина колонок (max 20 символов)
    sheet.columns.forEach((col, i) => {
      let max = String(headers[i] || '').length
      col.eachCell?.({ includeEmpty: false }, (cell) => {
        const len = String(cell.value || '').length
        if (len > max) max = len
      })
      col.width = Math.min(Math.max(max + 1, 8), 20)
    })

    // 7. Настройки печати
    sheet.pageSetup = {
      fitToPage: true,
      fitToWidth: 1,
      fitToHeight: 0,
      orientation: 'landscape',
      paperSize: 9, // A4
      margins: { left: 0.25, right: 0.25, top: 0.4, bottom: 0.4, header: 0.2, footer: 0.2 },
      printTitlesRow: headerRow.number + ':' + headerRow.number,
    }

    // 8. Отдача файла
    const buffer = await workbook.xlsx.writeBuffer()
    const today = new Date().toISOString().slice(0, 10)
    const filename = `${mode === 'orders' ? 'orders' : 'products'}_${today}.xlsx`

    await logAction(req.user, 'Экспорт Excel', `${mode}, записей: ${rows.length}`, req.ip)

    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`)
    res.send(Buffer.from(buffer))
  } catch (e) {
    next(e)
  }
})

export default r
