import Image from 'next/image'
import Link from 'next/link'
import { CalendarDays, Clock3, Heart, MapPin, MessageCircle, ShieldCheck, Sparkles, UsersRound } from 'lucide-react'
import { BUSINESS, SOCIAL_LINKS } from '@mab/shared'
import { listPublicBranches, listPublicServices } from '@mab/server'
import { CtaBand, ServiceCard } from '@/components/site'
import { BranchMapExplorer, FacebookInquiryBuilder, InquiryButton, SymptomCareMatcher } from '@/components/interactive'
import { EquipmentExplorer } from '@/components/explorers'

export const dynamic = 'force-dynamic'

export default async function HomePage() {
  const [branches, services] = await Promise.all([listPublicBranches(), listPublicServices()])
  const featured = services.filter((service) => service.isFeatured)
  const pool = featured.length > 0 ? [...featured, ...services] : services
  const seenCategories = new Set<string>()
  const showcase: typeof services = []
  for (const item of pool) {
    if (seenCategories.has(item.category)) continue
    seenCategories.add(item.category)
    showcase.push(item)
    if (showcase.length === 5) break
  }
  if (showcase.length < 5) {
    for (const item of pool) {
      if (showcase.some((existing) => existing.id === item.id)) continue
      showcase.push(item)
      if (showcase.length === 5) break
    }
  }

  return (
    <main>
      {/* 1. Full-bleed architectural opening */}
      <section className="hero-open">
        <div className="hero-media">
          <Image
            src="/images/hero-treatment-suite.jpg"
            alt="M.A.B. Dental Clinic treatment suite in warm ivory, walnut, and deep navy"
            fill
            priority
            sizes="100vw"
          />
          <div className="hero-scrim" aria-hidden="true" />
        </div>
        <div className="container hero-overlay">
          <div className="hero-copy">
            <h1>Dental care, thoughtfully done.</h1>
            <p className="hero-lede">
              Preventive, restorative, orthodontic, and family care across two Parañaque branches. Message our Facebook page to plan your visit.
            </p>
            <div className="hero-actions">
              <InquiryButton className="btn btn-primary" topic="Book an appointment">
                <MessageCircle size={17} /> Message on Facebook
              </InquiryButton>
              <Link href="/services" className="btn btn-outline">
                Explore treatments
              </Link>
            </div>
            <dl className="hero-facts">
              <div>
                <dt>Branches</dt>
                <dd>Valley 1 &amp; BF Homes</dd>
              </div>
              <div>
                <dt>Hours</dt>
                <dd>Mon–Sat, 8 AM–8 PM</dd>
              </div>
              <div>
                <dt>Assessment</dt>
                <dd>Free consultation</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      {/* Mobile quick actions right under hero */}
      <div className="mobile-home-actions container" aria-label="Quick actions">
        <Link href="/book" className="mobile-quick-tile">
          <MessageCircle size={18} />
          <span>
            <strong>Prepare FB message</strong>
            <small>Book or ask about pricing</small>
          </span>
        </Link>
        <Link href="/locations" className="mobile-quick-tile">
          <MapPin size={18} />
          <span>
            <strong>Find a branch</strong>
            <small>Live maps &amp; directions</small>
          </span>
        </Link>
        <a href={SOCIAL_LINKS.facebook} target="_blank" rel="noopener noreferrer" className="mobile-quick-tile">
          <CalendarDays size={18} />
          <span>
            <strong>Open Facebook</strong>
            <small>Message our clinic team</small>
          </span>
        </a>
      </div>

      {/* 2. Interactive symptom & concern matcher */}
      <section className="section section-limestone" id="care-matcher">
        <div className="container">
          <div className="section-heading-row">
            <div className="section-heading">
              <h2>Start with what brings you in.</h2>
              <p>Pick a concern below to see relevant treatments, visit durations, and how to inquire.</p>
            </div>
            <Link href="/services" className="text-action">
              Browse all {services.length} treatments
            </Link>
          </div>
          <SymptomCareMatcher services={services} />
        </div>
      </section>

      {/* 3. Signature treatments — rhythm of sizes */}
      <section className="section">
        <div className="container">
          <div className="section-heading-row">
            <div className="section-heading">
              <h2>Comprehensive care for every smile.</h2>
              <p>Every plan begins with a calm dentist assessment and clear next steps.</p>
            </div>
            <Link href="/services" className="text-action">
              View all services
            </Link>
          </div>
          <div className="showcase-grid">
            {showcase.map((service, index) => (
              <ServiceCard key={service.id} service={service} featured={index === 0} />
            ))}
          </div>
        </div>
      </section>

      {/* 4. Clinic craft — detail beside whole */}
      <section className="section section-limestone">
        <div className="container craft-layout">
          <div className="craft-visuals">
            <div className="craft-lead">
              <Image
                src="/images/clinic-reception.jpg"
                alt="Warm walnut and marble reception area at M.A.B. Dental Clinic"
                fill
                sizes="(max-width: 820px) 100vw, 48vw"
              />
            </div>
            <div className="craft-detail">
              <Image
                src="/images/clinic-signage.jpg"
                alt="M.A.B. Dental Clinic brass signage on slatted wood wall"
                fill
                sizes="(max-width: 820px) 60vw, 24vw"
              />
            </div>
          </div>
          <div className="craft-copy">
            <h2>A calmer kind of dental visit.</h2>
            <p>
              At {BUSINESS.name}, modern equipment meets warm hospitality. Whether you are visiting for a routine cleaning or a longer treatment plan, our team keeps every step clear and unhurried.
            </p>
            <ul className="craft-values">
              <li><UsersRound size={18} /> Dedicated dental team across both branches</li>
              <li><ShieldCheck size={18} /> Clean, modern treatment suites</li>
              <li><Heart size={18} /> Patient-centered comfort and clarity</li>
            </ul>
            <div className="craft-actions">
              <Link href="/our-clinic" className="btn btn-primary">
                Explore our clinic
              </Link>
              <InquiryButton className="btn btn-outline" topic="Free consultation & assessment">
                Ask a question
              </InquiryButton>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Interactive treatment room tour */}
      <section className="section">
        <div className="container">
          <EquipmentExplorer />
        </div>
      </section>

      {/* 6. Interactive two-branch live Google Map explorer */}
      <section className="section section-limestone" id="locations">
        <div className="container">
          <div className="section-heading-row">
            <div className="section-heading">
              <h2>Two Parañaque branches, one standard of care.</h2>
              <p>Switch between Valley 1 and BF Homes / Irineville to view live maps, phone numbers, and directions.</p>
            </div>
            <Link href="/locations" className="text-action">
              Compare branches
            </Link>
          </div>
          <BranchMapExplorer branches={branches} />
        </div>
      </section>

      {/* 7. Inline guided Facebook inquiry concierge */}
      <section className="section" id="inquire">
        <div className="container">
          <div className="section-heading">
            <h2>Message our Facebook page directly.</h2>
            <p>
              Prepare your branch, service, and preferred schedule below, copy the ready-to-send note, and paste it in Messenger on our official Facebook page.
            </p>
          </div>
          <div className="home-inquiry-wrap">
            <FacebookInquiryBuilder branches={branches} services={services} compact />
          </div>
        </div>
      </section>

      {/* 8. Honest review highlight + visit expectations */}
      <section className="section section-limestone">
        <div className="container trust-split">
          <div>
            <h2>How your inquiry works.</h2>
            <div className="steps-clean">
              <div>
                <strong>Message on Facebook</strong>
                <p>Share your branch, concern, or preferred schedule directly with our team.</p>
              </div>
              <div>
                <strong>Confirm availability</strong>
                <p>We reply with open Monday–Saturday slots or arrange a Sunday by-appointment visit.</p>
              </div>
              <div>
                <strong>Free consultation</strong>
                <p>Start with an in-person assessment and clear options tailored to your smile.</p>
              </div>
            </div>
          </div>
          <aside className="review-aside">
            <Sparkles size={22} />
            <h3>Honest patient reviews</h3>
            <p>
              We do not publish unverified testimonials. Valley 1 patients can read or leave feedback directly on Google.
            </p>
            <div className="review-aside-actions">
              {branches.find((branch) => branch.isGoogleBusinessVerified && branch.googleReviewUrl) && (
                <a
                  href={branches.find((branch) => branch.isGoogleBusinessVerified && branch.googleReviewUrl)!.googleReviewUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-outline btn-sm"
                >
                  Valley 1 Google review
                </a>
              )}
              <span className="meta-muted">
                <Clock3 size={13} /> Free consultation and assessment
              </span>
            </div>
          </aside>
        </div>
      </section>

      <CtaBand />
    </main>
  )
}
