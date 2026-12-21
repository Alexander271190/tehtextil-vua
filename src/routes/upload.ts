import { Router, type Request, type Response, type NextFunction } from 'express'
import path from 'path'
import fs from 'fs'
import multer from 'multer'
import * as db from '../db'
import { authenticate, requirePermission } from '../middleware/auth'
import { process as processImage } from '../services/image'
import { getAllSettings } from '../utils/settings-cache'

const r = Router()

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'frontend', 'uploads')
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true })

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 30 * 1024 * 1024 },
})

r.post('/', authenticate, requirePermission('media.upload'),
  upload.single('file'),
  async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.file) { res.status(400).json({ error: 'Файл не загружен' }); return }

      const s = await getAllSettings()
      const maxMb = Number(s.tech?.uploadMaxMb) || 15
      if (req.file.size > maxMb * 1024 * 1024) {
        res.status(413).json({ error: `Файл больше ${maxMb} МБ` }); return
      }

      let out
      try {
        out = await processImage(req.file.buffer)
      } catch (e: any) {
        res.status(e.status || 400).json({ error: 'Файл не является корректным изображением' })
        return
      }

      const filename = Date.now().toString(36) + Math.random().toString(36).slice(2, 8) + out.ext
      fs.writeFileSync(path.join(UPLOAD_DIR, filename), out.buffer)

      const url = '/uploads/' + filename
      const id = 'md_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5)
      try {
        await db.queryExec(
          'INSERT INTO media (id,filename,url,original_name,mime,size,width,height,uploaded_by) VALUES (?,?,?,?,?,?,?,?,?)',
          [id, filename, url, req.file.originalname || '', out.mime, out.buffer.length,
           out.width, out.height, req.user!.id]
        )
      } catch (e) { console.error('media insert', (e as Error).message) }

      res.json({ url, mediaId: id, width: out.width, height: out.height, size: out.buffer.length })
    } catch (e) {
      next(e)
    }
  }
)

export default r
