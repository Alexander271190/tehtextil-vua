import { Router, type Request, type Response, type NextFunction } from 'express'
import * as db from '../db'
import { getAllSettings } from '../utils/settings-cache'

const r = Router()

r.get('/robots.txt', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const s = await getAllSettings()
    if (s.tech?.seo?.robotsEnabled === false) {
      res.type('text/plain').send('User-agent: *\nDisallow: /'); return
    }
    const base = process.env.APP_URL || 'https://localhost'
    res.type('text/plain').send(`User-agent: *\nAllow: /\nSitemap: ${base}/sitemap.xml`)
  } catch (e) { next(e) }
})

r.get('/sitemap.xml', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const s = await getAllSettings()
    if (s.tech?.seo?.sitemapEnabled === false) { res.status(404).end(); return }
    const base = (process.env.APP_URL || 'https://localhost').replace(/\/$/, '')
    const [prods, cats, pages] = await Promise.all([
      db.queryRows<{ slug: string; updated_at: string }>(
        "SELECT slug, updated_at FROM products WHERE status='published' AND slug IS NOT NULL"
      ),
      db.queryRows<{ slug: string }>('SELECT slug FROM categories WHERE enabled=1 AND slug IS NOT NULL'),
      db.queryRows<{ slug: string }>('SELECT slug FROM pages WHERE active=1'),
    ])
    const urls = [
      { loc: base + '/', pri: '1.0', lastmod: null as string | null },
      ...cats.map(c => ({ loc: `${base}/katalog/${c.slug}`, pri: '0.7', lastmod: null as string | null })),
      ...prods.map(p => ({ loc: `${base}/tovar/${p.slug}`, pri: '0.6', lastmod: p.updated_at })),
      ...pages.map(p => ({ loc: `${base}/p/${p.slug}`, pri: '0.5', lastmod: null as string | null })),
    ]
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => {
  const lm = u.lastmod ? new Date(u.lastmod) : null
  const lastmod = lm && !isNaN(lm.getTime()) ? `<lastmod>${lm.toISOString().slice(0, 10)}</lastmod>` : ''
  return `  <url><loc>${u.loc}</loc>${lastmod}<priority>${u.pri}</priority></url>`
}).join('\n')}
</urlset>`
    res.type('application/xml').send(xml)
  } catch (e) { next(e) }
})

export default r
