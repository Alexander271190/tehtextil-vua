import 'dotenv/config'
import 'express-async-errors'
import express, { type Request, type Response, type NextFunction } from 'express'
import path from 'path'
import fs from 'fs'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import { errorLogger } from './middleware/errorLogger'
import { logError } from './utils/error-logger'

import * as db from './db'
import { startCleanupScheduler } from './utils/cleanup'
import { injectMeta, type MetaPayload } from './utils/seoHtml'

const app = express()
app.set('trust proxy', 1)
app.use(helmet({ contentSecurityPolicy: false }))
app.use(compression())
app.use(cors())
app.use(express.json({ limit: '25mb' }))
app.use(express.urlencoded({ extended: true, limit: '25mb' }))
app.use(errorLogger)

const UPLOAD_DIR = path.join(__dirname, '..', 'uploads')
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true })
app.use('/uploads', express.static(UPLOAD_DIR))
app.use('/vendor/quill', express.static(path.join(__dirname, '..', 'node_modules', 'quill', 'dist')))

const INDEX_HTML_PATH = path.join(__dirname, '..', 'frontend', 'index.html')
const INDEX_HTML = fs.existsSync(INDEX_HTML_PATH) ? fs.readFileSync(INDEX_HTML_PATH, 'utf8') : ''

const renderWithMeta = (res: Response, status: number, meta: MetaPayload): void => {
  res.status(status).type('html').send(injectMeta(INDEX_HTML, meta))
}

// Главная: SSR-мета из настроек. Объявлена ДО express.static
app.get('/', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rows = await db.queryRows<{ setting_value: string }>(
      "SELECT setting_value FROM settings WHERE setting_key='tech'"
    )
    const t = JSON.parse(rows[0]?.setting_value || '{}')
    renderWithMeta(res, 200, {
      title: t.siteTitle || 'ТехТекстиль',
      description: t.metaDescription || '',
      canonical: `${process.env.APP_URL || ''}/`,
    })
  } catch { next() }
})

app.use(express.static(path.join(__dirname, '..', 'frontend')))

// API-роуты
import authRoutes from './routes/auth'
import bootstrapRoutes from './routes/bootstrap'
import productsRoutes from './routes/products'
import categoriesRoutes from './routes/categories'
import slidesRoutes from './routes/slides'
import settingsRoutes from './routes/settings'
import usersRoutes from './routes/users'
import ordersRoutes from './routes/orders'
import uploadRoutes from './routes/upload'
import logRoutes from './routes/log'
import rolesRoutes from './routes/roles'
import mediaRoutes from './routes/media'
import pagesRoutes from './routes/pages'
import backupRoutes from './routes/backup'
import noticesRoutes from './routes/notices'
import seoRoutes from './routes/seo'
import exportRoutes from './routes/export'

app.use('/api', (_req, res, next) => {
  res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, private')
  res.setHeader('Pragma', 'no-cache')
  res.setHeader('Expires', '0')
  next()
})

app.use('/api/auth', authRoutes)
app.use('/api/bootstrap', bootstrapRoutes)
app.use('/api/products', productsRoutes)
app.use('/api/categories', categoriesRoutes)
app.use('/api/slides', slidesRoutes)
app.use('/api/settings', settingsRoutes)
app.use('/api/users', usersRoutes)
app.use('/api/orders', ordersRoutes)
app.use('/api/upload', uploadRoutes)
app.use('/api/log', logRoutes)
app.use('/api/roles', rolesRoutes)
app.use('/api/media', mediaRoutes)
app.use('/api/pages', pagesRoutes)
app.use('/api/backup', backupRoutes)
app.use('/api/notices', noticesRoutes)
app.use('/api/export', exportRoutes)
app.use(seoRoutes) // /robots.txt, /sitemap.xml — на корень

app.get('/api/health', async (_req: Request, res: Response): Promise<void> => {
  try {
    await db.query('SELECT 1')
    res.json({ status: 'ok', db: 'ok', uptime: process.uptime(), version: '2.0' })
  } catch (e: any) {
    res.status(500).json({ status: 'error', db: 'fail', error: e.message })
  }
})

// SSR: страница товара
app.get('/tovar/:slug', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rows = await db.queryRows<any>(
      "SELECT * FROM products WHERE slug=? AND status='published'",
      [req.params.slug]
    )
    if (!rows.length) {
      renderWithMeta(res, 404, { title: 'Товар не найден | ТехТекстиль' }); return
    }
    const p = rows[0]
    renderWithMeta(res, 200, {
      title: p.seo_title || `${p.title} — купить оптом | ТехТекстиль`,
      description: p.seo_description || (p.description || '').slice(0, 160),
      canonical: `${process.env.APP_URL || ''}/tovar/${p.slug}`,
      jsonLd: {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: p.title,
        description: p.description || '',
        offers: {
          '@type': 'Offer',
          priceCurrency: 'RUB',
          price: p.price != null ? String(p.price) : undefined,
          availability: p.in_stock ? 'InStock' : 'PreOrder',
        },
      },
    })
  } catch (e) { next(e) }
})

// SSR: общий каталог (без категории)
app.get('/katalog', async (_req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rows = await db.queryRows<{ setting_value: string }>(
      "SELECT setting_value FROM settings WHERE setting_key='tech'"
    )
    const t = JSON.parse(rows[0]?.setting_value || '{}')
    const site = t.siteTitle || 'ООО «ТехТекстиль»'
    renderWithMeta(res, 200, {
      title: `Каталог товаров — ${site}`,
      description: t.metaDescription || 'Каталог текстиля и хозтоваров оптом и в розницу.',
      canonical: `${process.env.APP_URL || ''}/katalog`,
    })
  } catch { next() }
})

// SSR: категория
app.get('/katalog/:slug', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rows = await db.queryRows<any>('SELECT * FROM categories WHERE slug=?', [req.params.slug])
    const c = rows[0]
    if (!c) {
      renderWithMeta(res, 404, { title: 'Категория не найдена | ТехТекстиль' }); return
    }
    renderWithMeta(res, 200, {
      title: c.seo_title || `${c.name} — купить оптом | ТехТекстиль`,
      description: c.seo_description || '',
      canonical: `${process.env.APP_URL || ''}/katalog/${c.slug}`,
    })
  } catch (e) { next(e) }
})

// SSR: статическая страница
app.get('/p/:slug', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const rows = await db.queryRows<any>('SELECT * FROM pages WHERE slug=? AND active=1', [req.params.slug])
    const pg = rows[0]
    if (!pg) {
      renderWithMeta(res, 404, { title: 'Страница не найдена | ТехТекстиль' }); return
    }
    renderWithMeta(res, 200, {
      title: pg.seo_title || pg.title || 'Страница | ТехТекстиль',
      description: pg.seo_description || '',
      canonical: `${process.env.APP_URL || ''}/p/${pg.slug}`,
    })
  } catch (e) { next(e) }
})

// SPA-fallback: всё, что не /api/* — отдаём index.html
app.get('*', (req: Request, res: Response): void => {
  if (req.path.startsWith('/api/')) {
    res.status(404).json({ error: 'API endpoint not found', code: 'api_not_found' }); return
  }
  renderWithMeta(res, 200, {})
})

// Глобальный обработчик ошибок
app.use((err: any, req: Request, res: Response, _next: NextFunction): void => {
  if (err.code === 'LIMIT_FILE_SIZE') {
    res.status(413).json({ error: 'Файл слишком большой', code: 'file_too_large' }); return
  }
  const status = err.status || 500
  if (status >= 500) {
    logError({
      level: 'error',
      source: 'handler',
      message: err.message || String(err),
      stack: err.stack ?? null,
      userId: (req as any).user?.id ?? null,
      userName: (req as any).user?.name ?? null,
      method: req.method,
      url: (req.originalUrl || '').slice(0, 500),
      statusCode: status,
      ip: req.ip ?? null,
    }).catch(() => {})
  }
  console.error('ERR', err)
  const response: any = { error: err.message || 'Server error' }
  if (typeof err.code === 'string' && /^[a-z][a-z0-9_]*$/.test(err.code)) {
    response.code = err.code
  }
  res.status(status).json(response)
})


// Старт: ждём БД, инициализируем схему, seed
;(async () => {
  let ready = false
  for (let i = 0; i < 90 && !ready; i++) {
    try {
      await db.query('SELECT 1')
      await require('./db/schema').initSchema()
      await require('./db/schema').migrate()
      await require('./middleware/rbac').ensurePermissionsSeeded()
      await require('./db/seed').seedInitialData()
      ready = true
      console.log('[db] ready')
    } catch (e: any) {
      console.log(`[db] wait ${i + 1}/90: ${e.message}`)
      await new Promise(r => setTimeout(r, 2000))
    }
  }
  startCleanupScheduler()
  const PORT = Number(process.env.PORT || 3000)
  const srv = app.listen(PORT, () => console.log('[app] http://0.0.0.0:' + PORT))

  const shutdown = () => {
    console.log('[app] SIGTERM, closing...')
    srv.close(async () => {
      try { await db.pool.end() } catch {}
      process.exit(0)
    })
    setTimeout(() => process.exit(1), 5000)
  }
  process.on('SIGTERM', shutdown)
  process.on('SIGINT', shutdown)
})()
