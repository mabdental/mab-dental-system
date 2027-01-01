import type { Metadata } from 'next'
import { Cormorant_Garamond, Plus_Jakarta_Sans } from 'next/font/google'
import { listPublicBranches, listPublicServices } from '@mab/server'
import { SiteFooter, SiteHeader } from '@/components/site'
import { SiteInteractiveProvider } from '@/components/interactive'
import { getPublicSiteUrl } from '@/lib/site-url'
import './globals.css'

const displayFont = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-display',
})

const sansFont = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
})

export const metadata: Metadata = {
  title: {
    default: 'M.A.B. Dental Clinic',
    template: '%s | M.A.B. Dental Clinic',
  },
  description: 'Modern dental care across Valley 1 and BF Homes, Parañaque City. Message our Facebook page to plan your visit.',
  metadataBase: new URL(getPublicSiteUrl()),
  openGraph: {
    title: 'M.A.B. Dental Clinic',
    description: 'Your Smile is Our Masterpiece.',
    type: 'website',
  },
}

export default async function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const [branches, services] = await Promise.all([listPublicBranches(), listPublicServices()])
  return (
    <html lang="en" className={`${displayFont.variable} ${sansFont.variable}`}>
      <body>
        <SiteInteractiveProvider branches={branches} services={services}>
          <SiteHeader />
          {children}
          <SiteFooter branches={branches} />
        </SiteInteractiveProvider>
      </body>
    </html>
  )
}
