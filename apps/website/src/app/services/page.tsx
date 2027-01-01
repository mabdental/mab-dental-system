import { MessageCircle } from 'lucide-react'
import { listPublicServices } from '@mab/server'
import { ServiceExplorer } from '@/components/explorers'
import { CtaBand, PageHero } from '@/components/site'
import { InquiryButton } from '@/components/interactive'

export const metadata = { title: 'Services' }
export const dynamic = 'force-dynamic'

export default async function ServicesPage({
  searchParams,
}: {
  searchParams: Promise<{ concern?: string }>
}) {
  const [services, params] = await Promise.all([listPublicServices(), searchParams])
  return (
    <main>
      <PageHero
        title="Find the care your smile needs."
        description="Explore treatments by category, concern, or keyword. Not sure what fits? Start with a free consultation."
        image="/images/services-hero.jpg"
        imageAlt="Dentist discussing a personalized dental care plan with a patient"
      >
        <div className="hero-actions">
          <InquiryButton className="btn btn-primary" topic="Free consultation & assessment">
            <MessageCircle size={16} /> Message on Facebook
          </InquiryButton>
        </div>
      </PageHero>
      <section className="section section-tight">
        <div className="container">
          <ServiceExplorer services={services} initialConcern={params.concern || ''} />
        </div>
      </section>
      <CtaBand />
    </main>
  )
}
