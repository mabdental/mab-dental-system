import { BUSINESS } from '@mab/shared'

export const metadata = { title: 'Terms' }

export default function TermsPage() {
  return (
    <main className="legal-page">
      <div className="container legal-container">
        <h1>Website terms.</h1>
        <p className="legal-updated">Please read before planning a visit with M.A.B. Dental Clinic.</p>
        <section>
          <h2>Appointment inquiries</h2>
          <p>
            Drafting a preferred date or time in the Facebook message helper does not reserve a slot. An appointment is confirmed only after the clinic team replies and verifies availability.
          </p>
        </section>
        <section>
          <h2>General dental information</h2>
          <p>
            Service descriptions on this site are general information only and do not diagnose any dental condition or replace an in-person assessment with a dentist.
          </p>
        </section>
        <section>
          <h2>External services</h2>
          <p>
            This website links to Facebook, Instagram, TikTok, Google Maps, and Google review destinations. Those third-party services operate under their own terms and privacy policies.
          </p>
        </section>
        <section>
          <h2>Contact</h2>
          <p>Questions about these terms may be sent to {BUSINESS.email}.</p>
        </section>
      </div>
    </main>
  )
}
