import type { MetadataRoute } from 'next'
import { SITE } from '@/lib/seo-pages'

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date()
  const paths = [
    '',
    '/login',
    '/faktura-z-pdf',
    '/fakturacia-freelancer',
    '/sk/faktura-z-emailu',
  ]
  return paths.map((path) => ({
    url: `${SITE}${path}`,
    lastModified: now,
    changeFrequency: path.startsWith('/fakt') || path.startsWith('/sk') ? 'weekly' : 'monthly',
    priority: path === '' ? 1 : path.startsWith('/fakt') || path.startsWith('/sk') ? 0.9 : 0.6,
  }))
}
