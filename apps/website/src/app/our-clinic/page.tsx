import Image from 'next/image'
import Link from 'next/link'
import { MessageCircle } from 'lucide-react'
import { EquipmentExplorer } from '@/components/explorers'
import { CtaBand, PageHero } from '@/components/site'
import { InquiryButton } from '@/components/interactive'

export const metadata = { title: 'Our Clinic' }

export default function OurClinicPage() {
  return (
    <main>
      <PageHero
        title="Designed around your comfort."
        description="A modern, welcoming space where thoughtful dentistry meets calm surroundings. Every detail is arranged to help you feel at ease."
        image="/images/clinic-reception.jpg"
        imageAlt="M.A.B. Dental Clinic warm fluted walnut and marble reception"
      >
        <div className="hero-actions">
          <InquiryButton className="btn btn-primary" topic="Free consultation & assessment">
            <MessageCircle size={16} /> Message on Facebook
          </InquiryButton>
          <Link href="/locations" className="btn btn-outline">
            Find a branch
          </Link>
        </div>
      </PageHero>

      <section className="section">
        <div className="container">
          <EquipmentExplorer />
        </div>
      </section>

      <section className="section section-limestone">
        <div className="container craft-layout">
          <div className="craft-visuals craft-visuals-single">
            <div className="craft-lead">
              <Image
                src="/images/clinic-signage.jpg"
                alt="M.A.B. Dental Clinic identity wall"
                fill
                sizes="(max-width: 820px) 100vw, 48vw"
              />
            </div>
          </div>
          <div className="craft-copy">
            <h2>Clear care from your first message.</h2>
            <p>
              From your initial Facebook inquiry to your consultation and follow-up visits, our team focuses on honest explanations, comfortable treatment rooms, and reliable scheduling.
            </p>
            <div className="craft-actions">
              <Link href="/contact" className="btn btn-primary">
                Contact the clinic
              </Link>
            </div>
          </div>
        </div>
      </section>

      <CtaBand />
    </main>
  )
}
