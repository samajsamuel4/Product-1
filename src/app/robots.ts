import type { MetadataRoute } from 'next'
import { SITE } from '@/lib/seo-pages'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/app/', '/api/'],
    },
    sitemap: `${SITE}/sitemap.xml`,
    host: SITE,
  }
}
