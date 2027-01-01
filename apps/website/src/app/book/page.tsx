import { CalendarDays, MessageCircle } from 'lucide-react'
import { BUSINESS, SOCIAL_LINKS } from '@mab/shared'
import { listPublicBranches, listPublicServices } from '@mab/server'
import { BookingFlow } from '@/components/booking'
import { PageHero } from '@/components/site'

export const metadata = { title: 'Message & Inquire' }
export const dynamic = 'force-dynamic'

export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ branch?: string; service?: string }>
}) {
  const [branches, services, params] = await Promise.all([
    listPublicBranches(),
    listPublicServices(),
    searchParams,
  ])
  return (
    <main>
      <PageHero
        title="Plan your visit via Facebook."
        description="Choose your branch, treatment or question, and preferred time. Copy the ready-to-send message and open our official Facebook page to chat with the clinic team."
        image="/images/hero-treatment-suite.jpg"
        imageAlt="M.A.B. Dental Clinic treatment suite"
      >
        <div className="hero-actions">
          <a href={SOCIAL_LINKS.facebook} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
            <MessageCircle size={16} /> Open Facebook Page
          </a>
          <span className="hero-inline-note">
            <CalendarDays size={16} /> {BUSINESS.hours.weekdayLabel}: {BUSINESS.hours.weekday}
          </span>
        </div>
      </PageHero>

      <section className="section section-limestone booking-section">
        <div className="container">
          <BookingFlow
            branches={branches}
            services={services}
            initialBranch={params.branch}
            initialService={params.service}
          />
        </div>
      </section>
    </main>
  )
}
