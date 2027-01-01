import Link from 'next/link'
import { MessageCircle, Sparkles } from 'lucide-react'
import { listPublicBranches } from '@mab/server'
import { CtaBand, EmptyReviews, PageHero, SectionHeading } from '@/components/site'
import { InquiryButton } from '@/components/interactive'

export const metadata = { title: 'Reviews' }
export const dynamic = 'force-dynamic'

export default async function ReviewsPage() {
  const branches = await listPublicBranches()
  const valley = branches.find((branch) => branch.isGoogleBusinessVerified && branch.googleReviewUrl)

  return (
    <main>
      <PageHero
        title="Real smiles. Real experiences."
        description="We keep patient feedback honest and source-backed. No fabricated testimonials, star counts, or unverified quotes."
        image="/images/clinic-signage.jpg"
        imageAlt="M.A.B. Dental Clinic identity wall"
      >
        <div className="hero-actions">
          <InquiryButton className="btn btn-primary" topic="Book an appointment">
            <MessageCircle size={16} /> Message on Facebook
          </InquiryButton>
          <Link href="/locations" className="btn btn-outline">
            Our branches
          </Link>
        </div>
      </PageHero>

      <section className="section">
        <div className="container">
          <SectionHeading
            title="Patient feedback."
            description="Only verified, published feedback will appear on this page."
          />
          <EmptyReviews />

          {valley?.googleReviewUrl && (
            <div className="review-cta">
              <div className="review-cta-icon">
                <Sparkles size={24} />
              </div>
              <div>
                <h2>Visited our Valley 1 branch?</h2>
                <p>Share your experience directly through the verified Valley 1 Google review page.</p>
              </div>
              <a
                href={valley.googleReviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
              >
                Leave a Google review
              </a>
            </div>
          )}
        </div>
      </section>

      <CtaBand />
    </main>
  )
}
