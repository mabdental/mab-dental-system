import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Check, MessageCircle, ShieldCheck } from 'lucide-react'
import { getServiceBySlug } from '@mab/shared'
import { listPublicServices } from '@mab/server'
import { CtaBand, FaqAccordion, PageHero, ServiceCard, SectionHeading } from '@/components/site'
import { InquiryButton } from '@/components/interactive'

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const services = await listPublicServices()
  const service = getServiceBySlug((await params).slug, services)
  return service ? { title: service.name } : { title: 'Service' }
}

export default async function ServiceDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const services = await listPublicServices()
  const slug = (await params).slug
  const service = getServiceBySlug(slug, services)
  if (!service) notFound()

  const commonSigns =
    service.slug === 'root-canal-therapy'
      ? ['Persistent tooth pain', 'Sensitivity to hot or cold', 'Swollen or tender gums', 'Tooth discoloration', 'Tenderness when biting']
      : ['A change you have noticed', 'Discomfort affecting eating or sleep', 'Questions about cosmetic or restorative options', 'Interest in preventive maintenance']
  const related = services.filter((item) => item.category === service.category && item.slug !== service.slug).slice(0, 3)

  return (
    <main>
      <PageHero
        title={service.name}
        description={service.longDescription}
        image={service.imageUrl}
        imageAlt={service.name}
      >
        <div className="hero-actions">
          <InquiryButton className="btn btn-primary" serviceSlug={service.slug} topic="Book an appointment">
            <MessageCircle size={16} /> Ask on Facebook
          </InquiryButton>
          <Link href={`/book?service=${service.slug}`} className="btn btn-outline">
            Prepare message
          </Link>
        </div>
        <p className="hero-meta-note">Typical visit duration: {service.defaultDurationMinutes} minutes · {service.category}</p>
      </PageHero>

      <section className="section">
        <div className="container detail-intro">
          <div>
            <h2>Care that starts with a clear conversation.</h2>
            <p>
              {service.longDescription} Pricing and exact timing depend on your in-person dental assessment.
            </p>
          </div>
          <div className="detail-callout">
            <ShieldCheck size={22} />
            <div>
              <strong>Personalized assessment</strong>
              <span>Our dentists explain every option before any treatment begins.</span>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-limestone">
        <div className="container">
          <SectionHeading title="Common reasons to discuss this care." />
          <div className="sign-grid">
            {commonSigns.map((sign) => (
              <div className="sign-card" key={sign}>
                <Check size={17} />
                <span>{sign}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHeading
            title="What to expect."
            description="Broad stages your dentist will walk through during your visit."
          />
          <div className="process-grid">
            {service.processSteps.map((step) => (
              <div className="process-step" key={step}>
                <h3>{step}</h3>
                <p>Discussed clearly with your dentist as part of your care plan.</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-limestone">
        <div className="container faq-columns">
          <div>
            <h2>Frequently asked questions.</h2>
            <p>Need something specific? Message our Facebook page and the team will gladly help.</p>
            <InquiryButton className="btn btn-outline" serviceSlug={service.slug} topic="Ask about treatment pricing">
              <MessageCircle size={16} /> Ask about pricing
            </InquiryButton>
          </div>
          <FaqAccordion items={service.faq} />
        </div>
      </section>

      {related.length > 0 && (
        <section className="section">
          <div className="container">
            <div className="section-heading-row">
              <SectionHeading title="Related treatments." />
              <Link href="/services" className="text-action">
                View all services
              </Link>
            </div>
            <div className="service-grid related-grid">
              {related.map((item) => (
                <ServiceCard key={item.id} service={item} />
              ))}
            </div>
          </div>
        </section>
      )}

      <CtaBand />
    </main>
  )
}
