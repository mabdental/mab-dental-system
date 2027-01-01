import { BUSINESS } from '@mab/shared'

export const metadata = { title: 'Privacy Notice' }

export default function PrivacyPage() {
  return (
    <main className="legal-page">
      <div className="container legal-container">
        <h1>Privacy notice.</h1>
        <p className="legal-updated">How M.A.B. Dental Clinic handles website browsing and Facebook inquiries.</p>
        <section>
          <h2>No patient data stored by the message builder</h2>
          <p>
            The message composer on this website runs locally in your browser to help you draft a clear inquiry before opening Facebook. It does not submit or store your name, phone number, or dental notes on our website servers.
          </p>
        </section>
        <section>
          <h2>Messaging through Facebook</h2>
          <p>
            When you continue to our official Facebook page, any messages you send are governed by Facebook’s own privacy practices and handled directly by authorized clinic staff to coordinate appointments and answer questions.
          </p>
        </section>
        <section>
          <h2>Clinic records</h2>
          <p>
            Once an appointment is confirmed with the clinic, authorized staff record only the operational information needed for scheduling and visit coordination. To ask about correction or removal of clinic contact details, email {BUSINESS.email}.
          </p>
        </section>
        <section>
          <h2>Questions</h2>
          <p>For privacy questions, contact {BUSINESS.email}. Please avoid sending sensitive medical records in public comments.</p>
        </section>
      </div>
    </main>
  )
}
