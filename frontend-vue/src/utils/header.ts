import { esc } from './format'

/**
 * Строит HTML-шапку документа для PDF-печати.
 * Берёт поля из tech: exportHeaderEnabled / exportHeaderText / exportHeaderAlign
 */
export function buildHeaderHtml(tech: Record<string, any> | null | undefined): string {
  if (!tech || !tech.exportHeaderEnabled || !tech.exportHeaderText) return ''

  const align = tech.exportHeaderAlign || 'left'
  const lines = String(tech.exportHeaderText)
    .split('\n')
    .map((l) => esc(l.trim()))
    .filter(Boolean)

  if (lines.length === 0) return ''

  let html = `<div style="text-align:${align};margin-bottom:25px;line-height:1.4;color:#000;">`
  lines.forEach((line, idx) => {
    const isFirst = idx === 0
    const weight = isFirst ? 'bold' : 'normal'
    const size = isFirst ? '12pt' : '10pt'
    html += `<div style="font-weight:${weight};font-size:${size};">${line}</div>`
  })
  html += '</div>'
  return html
}
