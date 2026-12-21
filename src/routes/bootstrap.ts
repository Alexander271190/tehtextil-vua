import { Router, type Request, type Response } from 'express'
import * as db from '../db'
import { getAllSettings } from '../utils/settings-cache'
import { authenticate } from '../middleware/auth'
import type { Product, Slide } from '../types'

const r = Router()

const sp = (s: unknown): string[] => {
  if (Array.isArray(s)) return s as string[]
  if (s && typeof s === 'object') return s as string[]
  try { return JSON.parse(String(s || '[]')) } catch { return [] }
}

function mapProduct(p: Product) {
  return {
    ...p,
    specs: sp(p.specs),
    gallery: sp(p.gallery),
    price: p.price == null ? null : Number(p.price),
    in_stock: !!p.in_stock,
    recommended: !!p.recommended,
  }
}

function mapSlide(s: Slide) {
  return { ...s, active: !!s.active }
}

// Админский bootstrap
r.get('/', authenticate, async (req: Request, res: Response): Promise<void> => {
  const [settings, cats, prods, slides, pages, notices] = await Promise.all([
    getAllSettings(),
    db.queryRows('SELECT * FROM categories ORDER BY sort_order ASC, name ASC'),
    db.queryRows<Product>('SELECT * FROM products ORDER BY sort_order ASC, created_at ASC'),
    db.queryRows<Slide>('SELECT * FROM slides ORDER BY sort_order ASC, id ASC'),
    db.queryRows('SELECT * FROM pages ORDER BY sort_order ASC, title ASC'),
    db.queryRows('SELECT * FROM notices ORDER BY sort_order ASC, id ASC'),
  ])

  let outSettings: any = settings
  if (req.user!.role !== 'superadmin') {
    const tech = { ...(settings.tech || {}) }
    delete tech.smtp
    delete tech.telegram
    outSettings = { ...settings, tech }
  }

  res.json({
    settings: outSettings,
    categories: cats,
    products: prods.map(mapProduct),
    slides: slides.map(mapSlide),
    pages,
    notices,
  })
})

// Публичный bootstrap
r.get('/public', async (_req: Request, res: Response): Promise<void> => {
  const s = await getAllSettings()

  const pubTech = { ...(s.tech || {}) }
  delete pubTech.smtp
  delete pubTech.telegram
  delete pubTech.rateLimitLoginAttempts
  delete pubTech.maintenanceWhitelistIPs

  const pubSettings = {
    general: s.general,
    content: s.content,
    delivery: s.delivery,
    colors: s.colors,
    visibility: s.visibility,
    slider: s.slider,
    cardSettings: s.cardSettings,
    homeSections: s.homeSections,
    tech: pubTech,
  }

  const [cats, prods, slides, pages, notices] = await Promise.all([
    db.queryRows('SELECT * FROM categories WHERE enabled=1 ORDER BY sort_order ASC, name ASC'),
    db.queryRows<Product>("SELECT * FROM products WHERE status='published' ORDER BY sort_order ASC, created_at ASC"),
    db.queryRows<Slide>(`SELECT * FROM slides WHERE active=1
      AND (start_at IS NULL OR start_at <= NOW())
      AND (end_at   IS NULL OR end_at   >= NOW())
      ORDER BY sort_order ASC, id ASC`),
    db.queryRows('SELECT id,slug,title,sort_order FROM pages WHERE active=1 ORDER BY sort_order ASC'),
    db.queryRows(`SELECT * FROM notices WHERE enabled=1
      AND (starts_at IS NULL OR starts_at <= NOW())
      AND (ends_at   IS NULL OR ends_at   >= NOW())
      ORDER BY sort_order ASC, id ASC`),
  ])

  res.json({
    settings: pubSettings,
    categories: cats,
    products: prods.map(mapProduct),
    slides: slides.map(mapSlide),
    pages,
    notices,
  })
})

export default r
