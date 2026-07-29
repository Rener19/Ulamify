import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: '/api/',
    },
    sitemap: 'https://ulamify.vercel.app/sitemap.xml',
  }
}
export const dynamic = 'force-static'; 
