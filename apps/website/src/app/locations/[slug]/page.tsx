import Image from 'next/image'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Clock3, MapPin, MessageCircle, Phone, Sparkles } from 'lucide-react'
import { BUSINESS, getBranchBySlug, getDirectionsUrl, getMapEmbedUrl } from '@mab/shared'
import { listPublicBranches, listPublicServices } from '@mab/server'
import { CtaBand, SectionHeading } from '@/components/site'
import { InquiryButton } from '@/components/interactive'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const branches = await listPublicBranches()
  const branch = getBranchBySlug((await params).slug, branches)
  return branch ? { title: branch.name } : { title: 'Branch' }
}

export default async function BranchDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const [branches, services] = await Promise.all([listPublicBranches(), listPublicServices()])
  const branch = getBranchBySlug((await params).slug, branches)
  if (!branch) notFound()

  return (
    <main>
      <section className="page-hero">
        <div className="container page-hero-grid">
          <div className="page-hero-copy">
            <h1>{branch.name}</h1>
            <p className="hero-description">
              {branch.address}. Open Monday–Saturday, 8:00 AM–8:00 PM; Sunday strictly by appointment.
            </p>
            <div className="hero-actions">
              <InquiryButton className="btn btn-primary" branchSlug={branch.slug} topic="Book an appointment">
                <MessageCircle size={16} /> Message for {branch.shortName}
              </InquiryButton>
              <a href={getDirectionsUrl(branch)} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
                <MapPin size={16} /> Google Maps
              </a>
            </div>
          </div>
          <div className="page-hero-image">
            <Image src={branch.imageUrl} alt={`${branch.name} interior`} fill priority sizes="(max-width: 820px) 100vw, 52vw" />
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container branch-info-layout">
          <div>
            <h2>Before your visit.</h2>
            <div className="branch-fact-list">
              <div>
                <MapPin size={20} />
                <span>
                  <strong>Address</strong>
                  {branch.address}
                  <small>{branch.plusCode}</small>
                </span>
              </div>
              <div>
                <Phone size={20} />
                <span>
                  <strong>Smart</strong>
                  <a href={'tel:' + branch.smartPhone.replace(/\s/g, '')}>{branch.smartPhone}</a>
                </span>
              </div>
              <div>
                <Phone size={20} />
                <span>
                  <strong>Globe</strong>
                  <a href={'tel:' + branch.globePhone.replace(/\s/g, '')}>{branch.globePhone}</a>
                </span>
              </div>
              <div>
                <Clock3 size={20} />
                <span>
                  <strong>Hours</strong>
                  {BUSINESS.hours.weekdayLabel}: {BUSINESS.hours.weekday}
                  <small>Sunday: {BUSINESS.hours.sunday}</small>
                </span>
              </div>
            </div>

            <div className="branch-info-actions">
              <a href={getDirectionsUrl(branch)} target="_blank" rel="noopener noreferrer" className="btn btn-outline">
                <MapPin size={16} /> Open Google Maps
              </a>
              {branch.isGoogleBusinessVerified && branch.googleReviewUrl ? (
                <a href={branch.googleReviewUrl} target="_blank" rel="noopener noreferrer" className="btn btn-brass">
                  <Sparkles size={16} /> Leave a Google review
                </a>
              ) : null}
            </div>
            {!branch.isGoogleBusinessVerified && (
              <p className="meta-muted" style={{ marginTop: '0.9rem' }}>
                Google review link is not published for this branch yet.
              </p>
            )}
          </div>

          <div className="map-frame-wrap map-frame-tall">
            <iframe
              src={getMapEmbedUrl(branch)}
              title={`${branch.name} Google Map`}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
        </div>
      </section>

      <section className="section section-limestone">
        <div className="container">
          <SectionHeading title="Treatments available." />
          <div className="service-pill-grid">
            {services.slice(0, 12).map((service) => (
              <Link href={`/services/${service.slug}`} key={service.id}>
                <span>{service.name}</span>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <CtaBand title={`Plan your visit to ${branch.shortName}.`} branchSlug={branch.slug} />
    </main>
  )
}
