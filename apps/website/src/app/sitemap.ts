import type { MetadataRoute } from 'next'
import { listPublicBranches, listPublicServices } from '@mab/server'
import { getPublicSiteUrl } from '@/lib/site-url'

export const dynamic = 'force-dynamic'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = getPublicSiteUrl()
  const [branches, services] = await Promise.all([listPublicBranches(), listPublicServices()])
  const staticRoutes = ['', '/services', '/locations', '/our-clinic', '/reviews', '/contact', '/book', '/privacy', '/terms']
  return [
    ...staticRoutes.map((route) => ({ url: base + route, lastModified: new Date() })),
    ...services.map((service) => ({ url: base + '/services/' + service.slug, lastModified: new Date() })),
    ...branches.map((branch) => ({ url: base + '/locations/' + branch.slug, lastModified: new Date() })),
  ]
}
