export function getPublicSiteUrl(): string {
  const configured = (process.env.MAB_PUBLIC_SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || '').trim()
  if (configured) return configured.replace(/\/$/, '')
  return process.env.NODE_ENV === 'production' ? 'https://mabdental.vercel.app' : 'http://localhost:3000'
}
