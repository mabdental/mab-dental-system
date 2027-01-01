'use client'

import type { Branch, Service } from '@mab/shared'
import { FacebookInquiryBuilder } from './interactive'

export function BookingFlow({
  branches,
  services,
  initialBranch = '',
  initialService = '',
}: {
  branches: Branch[]
  services: Service[]
  initialBranch?: string
  initialService?: string
}) {
  return (
    <section className="booking-card">
      <div className="booking-card-intro">
        <h2>Prepare your Facebook message</h2>
        <p>
          All appointments and inquiries are handled directly on our official M.A.B. Dental Clinic Facebook page. Pick your details below, copy the message, and send it in Messenger.
        </p>
      </div>
      <FacebookInquiryBuilder
        branches={branches}
        services={services}
        initialBranch={initialBranch}
        initialService={initialService}
        initialTopic="Book an appointment"
      />
    </section>
  )
}
