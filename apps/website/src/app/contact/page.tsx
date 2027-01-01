import Link from 'next/link'
import { Camera, Clock3, Globe2, Mail, MapPin, MessageCircle, Phone, Smartphone } from 'lucide-react'
import { BUSINESS, SOCIAL_LINKS, getDirectionsUrl } from '@mab/shared'
import { listPublicBranches } from '@mab/server'
import { CtaBand, ContactCard, FaqAccordion, PageHero, SectionHeading } from '@/components/site'
import { BranchMapExplorer, InquiryButton } from '@/components/interactive'

export const metadata = { title: 'Contact' }
export const dynamic = 'force-dynamic'

const faqs = [
  {
    question: 'How do I book an appointment or ask a question?',
    answer: 'All inquiries and scheduling happen directly through our official M.A.B. Dental Clinic Facebook page. You can prepare your message here or tap Message on Facebook anytime.',
  },
  {
    question: 'What are your clinic hours?',
    answer: `${BUSINESS.hours.weekdayLabel}: ${BUSINESS.hours.weekday}. Sunday: ${BUSINESS.hours.sunday}.`,
  },
  {
    question: 'Can I ask about treatment costs?',
    answer: 'Yes. Send a message on our Facebook page for general guidance. Final treatment pricing depends on your in-person assessment.',
  },
  {
    question: 'Which branch should I visit?',
    answer: 'Visit whichever branch is closer to you in Parañaque City — Valley 1 or BF Homes / Irineville. Both locations share the same clinic hours.',
  },
]

export default async function ContactPage() {
  const branches = await listPublicBranches()

  return (
    <main>
      <PageHero
        title="We’re here to help."
        description="Have a question or ready to plan a visit? Message our official Facebook page directly, or reach either Parañaque branch by phone."
        image="/images/clinic-reception.jpg"
        imageAlt="M.A.B. Dental Clinic reception desk"
      >
        <div className="hero-actions">
          <a href={SOCIAL_LINKS.facebook} target="_blank" rel="noopener noreferrer" className="btn btn-primary">
            <MessageCircle size={16} /> Open Facebook Page
          </a>
          <Link href="/book" className="btn btn-outline">
            Prepare message
          </Link>
        </div>
      </PageHero>

      <section className="section">
        <div className="container">
          <SectionHeading
            title="Stay connected."
            description="Facebook is our primary channel for appointments, pricing inquiries, and Sunday requests."
          />
          <div className="contact-grid">
            <ContactCard
              icon={<MessageCircle size={20} />}
              title="Facebook Page"
              action={
                <a href={SOCIAL_LINKS.facebook} target="_blank" rel="noopener noreferrer" className="btn btn-primary btn-sm">
                  Message on Facebook
                </a>
              }
            >
              <p>Fastest way to ask about schedules, treatment options, and Sunday availability.</p>
            </ContactCard>

            <ContactCard icon={<Phone size={20} />} title="Phone">
              <div className="stacked-links">
                {branches.map((branch) => (
                  <span key={branch.id}>
                    <strong>{branch.shortName}</strong>
                    <a href={'tel:' + branch.smartPhone.replace(/\s/g, '')}>{branch.smartPhone}</a>
                    <a href={'tel:' + branch.globePhone.replace(/\s/g, '')}>{branch.globePhone}</a>
                  </span>
                ))}
              </div>
            </ContactCard>

            <ContactCard icon={<Mail size={20} />} title="Email">
              <a href={'mailto:' + BUSINESS.email}>{BUSINESS.email}</a>
              <p>For general written correspondence.</p>
            </ContactCard>

            <ContactCard icon={<Clock3 size={20} />} title="Clinic Hours">
              <p>
                {BUSINESS.hours.weekdayLabel}<br />
                {BUSINESS.hours.weekday}
              </p>
              <p>
                Sunday<br />
                {BUSINESS.hours.sunday}
              </p>
            </ContactCard>

            {branches.map((branch) => (
              <ContactCard key={branch.id} icon={<MapPin size={20} />} title={branch.name}>
                <p>{branch.address}</p>
                <a href={getDirectionsUrl(branch)} target="_blank" rel="noopener noreferrer" className="text-action">
                  Open Google Maps
                </a>
              </ContactCard>
            ))}
          </div>

          <div className="social-strip">
            <span>Follow M.A.B. Dental Clinic</span>
            <a href={SOCIAL_LINKS.facebook} target="_blank" rel="noopener noreferrer">
              <Globe2 size={17} /> Facebook
            </a>
            <a href={SOCIAL_LINKS.instagram} target="_blank" rel="noopener noreferrer">
              <Camera size={17} /> Instagram
            </a>
            <a href={SOCIAL_LINKS.tiktok} target="_blank" rel="noopener noreferrer">
              <Smartphone size={17} /> TikTok
            </a>
          </div>
        </div>
      </section>

      <section className="section section-limestone">
        <div className="container">
          <SectionHeading title="Find us on the map." />
          <BranchMapExplorer branches={branches} />
        </div>
      </section>

      <section className="section">
        <div className="container faq-columns">
          <div>
            <h2>Common questions.</h2>
            <p>Still unsure what to ask? Use our quick message helper to organize your inquiry before opening Facebook.</p>
            <InquiryButton className="btn btn-outline" topic="Free consultation & assessment">
              <MessageCircle size={16} /> Prepare inquiry
            </InquiryButton>
          </div>
          <FaqAccordion items={faqs} />
        </div>
      </section>

      <CtaBand />
    </main>
  )
}
