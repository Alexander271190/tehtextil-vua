import * as db from '../db'
import nodemailer from 'nodemailer'
import { getAllSettings } from '../utils/settings-cache'
import type { OrderItem } from '../types'

export interface SmtpCfg { host?: string; port?: number; user?: string; pass?: string; from?: string; to?: string }
export interface TgCfg { token?: string; chatId?: string }

interface NotifyOrder {
  id: number
  order_num: string
  contact: string
  phone?: string | null
  email?: string | null
  company?: string | null
  delivery?: string | null
  items: OrderItem[]
  total: number | string
}

function esc(s: unknown): string {
  return String(s ?? '').replace(/[&<>"']/g, c =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' } as Record<string, string>)[c])
}

async function logNotify(
  channel: string,
  orderId: number | null,
  payload: unknown,
  status: string,
  error: string | null = null
): Promise<void> {
  try {
    await db.queryExec(
      'INSERT INTO notifications (channel,order_id,payload,status,error) VALUES (?,?,?,?,?)',
      [channel, orderId, JSON.stringify(payload), status, error]
    )
  } catch (e) { console.error('notify-log', (e as Error).message) }
}

async function sendEmail(order: NotifyOrder, cfg: SmtpCfg): Promise<{ ok?: boolean; skipped?: boolean }> {
  if (!cfg.host || !cfg.to) return { skipped: true }
  const tr = nodemailer.createTransport({
    host: cfg.host,
    port: Number(cfg.port) || 587,
    secure: Number(cfg.port) === 465,
    auth: cfg.user ? { user: cfg.user, pass: cfg.pass } : undefined,
  })
  const html = `<h2>Новая заявка ${esc(order.order_num)}</h2>
    <p><b>Контакт:</b> ${esc(order.contact)}<br/>
    <b>Телефон:</b> ${esc(order.phone || '—')}<br/>
    <b>Email:</b> ${esc(order.email || '—')}<br/>
    <b>Организация:</b> ${esc(order.company || '—')}<br/>
    <b>Доставка:</b> ${esc(order.delivery || '—')}</p>
    <p><b>Позиции:</b></p>
    <ul>${(order.items || []).map(i =>
      `<li>${esc(i.title)} × ${esc(i.qty)} (${i.price != null ? esc(i.price) + ' ₽' : 'по запросу'})</li>`).join('')}</ul>
    <p><b>Итого:</b> ${esc(order.total)} ₽</p>`
  await tr.sendMail({ from: cfg.from || cfg.user, to: cfg.to, subject: `Заявка ${order.order_num}`, html })
  return { ok: true }
}

async function sendTelegram(order: NotifyOrder, cfg: TgCfg): Promise<{ ok?: boolean; skipped?: boolean }> {
  if (!cfg.token || !cfg.chatId) return { skipped: true }
  const text = `🛒 Заявка ${order.order_num}\n${order.contact}${order.phone ? ' / ' + order.phone : ''}\n` +
    `Позиций: ${order.items.length}, сумма: ${order.total} ₽`
  const url = `https://api.telegram.org/bot${cfg.token}/sendMessage`
  const r = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: cfg.chatId, text }),
  })
  const d = await r.json() as { ok: boolean; description?: string }
  if (!d.ok) throw new Error(d.description || 'telegram error')
  return { ok: true }
}

export async function notifyNewOrder(order: NotifyOrder): Promise<{ email?: any; telegram?: any }> {
  const s = await getAllSettings()
  const cfg = (s.tech || {}) as { smtp?: SmtpCfg; telegram?: TgCfg }

  let emailRes: any
  try {
    emailRes = await sendEmail(order, cfg.smtp || {})
    await logNotify('email', order.id, order, emailRes.skipped ? 'skipped' : 'sent')
  } catch (e) {
    await logNotify('email', order.id, order, 'error', (e as Error).message)
  }

  let tgRes: any
  try {
    tgRes = await sendTelegram(order, cfg.telegram || {})
    await logNotify('telegram', order.id, order, tgRes.skipped ? 'skipped' : 'sent')
  } catch (e) {
    await logNotify('telegram', order.id, order, 'error', (e as Error).message)
  }

  return { email: emailRes, telegram: tgRes }
}

export async function testSmtp(cfg: SmtpCfg): Promise<boolean> {
  await sendEmail({ id: 0, order_num: 'TEST', contact: 'test', items: [], total: 0 }, cfg)
  return true
}

export async function testTelegram(cfg: TgCfg): Promise<boolean> {
  await sendTelegram({ id: 0, order_num: 'TEST', contact: 'test', items: [], total: 0 }, cfg)
  return true
}
