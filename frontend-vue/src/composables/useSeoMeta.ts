import { watchEffect, unref } from 'vue'

export interface SeoMeta {
  title?: any
  description?: any
  canonical?: any
  ogImage?: any
  jsonLd?: any
}

export function useSeoMeta(meta: SeoMeta): void {
  watchEffect(() => {
    const t = unref(meta.title)
    const d = unref(meta.description)
    const c = unref(meta.canonical)
    const o = unref(meta.ogImage)
    const j = unref(meta.jsonLd)

    if (t) document.title = t

    // meta description
    let md = document.querySelector('meta[name="description"]') as HTMLMetaElement | null
    if (!md) {
      md = document.createElement('meta')
      md.setAttribute('name', 'description')
      document.head.appendChild(md)
    }
    md.setAttribute('content', d || '')

    // og:title
    let ogT = document.querySelector('meta[property="og:title"]') as HTMLMetaElement | null
    if (!ogT) {
      ogT = document.createElement('meta')
      ogT.setAttribute('property', 'og:title')
      document.head.appendChild(ogT)
    }
    ogT.setAttribute('content', t || '')

    // og:description
    let ogD = document.querySelector('meta[property="og:description"]') as HTMLMetaElement | null
    if (!ogD) {
      ogD = document.createElement('meta')
      ogD.setAttribute('property', 'og:description')
      document.head.appendChild(ogD)
    }
    ogD.setAttribute('content', d || '')

    // og:image
    let ogI = document.querySelector('meta[property="og:image"]') as HTMLMetaElement | null
    if (o) {
      if (!ogI) {
        ogI = document.createElement('meta')
        ogI.setAttribute('property', 'og:image')
        document.head.appendChild(ogI)
      }
      ogI.setAttribute('content', o)
    } else if (ogI) {
      ogI.remove()
    }

    // canonical
    let can = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null
    if (c) {
      if (!can) {
        can = document.createElement('link')
        can.setAttribute('rel', 'canonical')
        document.head.appendChild(can)
      }
      can.setAttribute('href', c)
    } else if (can) {
      can.remove()
    }

    // JSON-LD — старая удаляется, новая добавляется
    const existingLd = document.querySelector('script[data-seo-jsonld="1"]')
    if (existingLd) existingLd.remove()
    if (j) {
      const s = document.createElement('script')
      s.type = 'application/ld+json'
      s.setAttribute('data-seo-jsonld', '1')
      s.textContent = JSON.stringify(j).replace(/</g, '\\u003c')
      document.head.appendChild(s)
    }
  })
}
