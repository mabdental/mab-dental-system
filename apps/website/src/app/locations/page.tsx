import Link from 'next/link'
import { MessageCircle } from 'lucide-react'
import { listPublicBranches } from '@mab/server'
import { BranchCard, CtaBand, PageHero, SectionHeading } from '@/components/site'
import { BranchMapExplorer, InquiryButton } from '@/components/interactive'

export const metadata = { title: 'Locations' }
export const dynamic = 'force-dynamic'

export default async function LocationsPage() {
  const branches = await listPublicBranches()
  return (
    <main>
      <PageHero
        title="Two locations. One standard of care."
        description="Visit M.A.B. Dental Clinic in Valley 1 or BF Homes / Irineville, Parañaque City. Both branches share Monday–Saturday hours, 8:00 AM–8:00 PM."
        image="/images/clinic-signage.jpg"
        imageAlt="M.A.B. Dental Clinic wooden wall signage"
      >
        <div className="hero-actions">
          <InquiryButton className="btn btn-primary" topic="Book an appointment">
            <MessageCircle size={16} /> Message on Facebook
          </InquiryButton>
          <Link href="/book" className="btn btn-outline">
            Prepare message
          </Link>
        </div>
      </PageHero>

      <section className="section section-limestone">
        <div className="container">
          <SectionHeading
            title="Live branch maps."
            description="Switch branches to inspect the exact Google Maps pin, call directly, or message the team."
          />
          <BranchMapExplorer branches={branches} />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionHeading title="All branches at a glance." />
          <div className="branch-grid">
            {branches.map((branch) => (
              <BranchCard key={branch.id} branch={branch} />
            ))}
          </div>
        </div>
      </section>

      <CtaBand />
    </main>
  )
}
