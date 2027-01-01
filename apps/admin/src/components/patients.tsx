'use client'

import Link from 'next/link'
import { useState } from 'react'
import { ArrowLeft, ChevronRight, Search } from 'lucide-react'
import { EmptyAdminState, WorkspaceHeader, formatDate, formatMoney, type AppointmentRecord } from './ui'
import { AppointmentTable } from './appointments'

export function PatientsView({ data }: { data: Record<string, any> }) {
  const [query, setQuery] = useState('')
  const patients = (data.patients || []) as {
    id: string
    fullName: string
    phone: string
    email?: string
    appointments: AppointmentRecord[]
  }[]

  const filtered = patients.filter(
    (patient) =>
      !query ||
      [patient.fullName, patient.phone, patient.email].join(' ').toLowerCase().includes(query.toLowerCase()),
  )

  return (
    <div>
      <WorkspaceHeader
        title="Patient directory."
        description="Lightweight operational directory for visit coordination. Not a certified EHR."
      />
      <div className="filter-bar">
        <label className="search-field">
          <Search size={16} />
          <input
            placeholder="Search name, phone, or email"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
      </div>
      <section className="admin-card table-card">
        <div className="table-meta">
          <span><strong>{filtered.length}</strong> patients</span>
          <span>Minimal operational data only</span>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Patient</th>
                <th>Contact</th>
                <th>Visits</th>
                <th>Last completed</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {filtered.map((patient) => (
                <tr key={patient.id}>
                  <td data-label="Patient">
                    <Link href={'/patients/' + patient.id} className="table-primary">{patient.fullName}</Link>
                  </td>
                  <td data-label="Contact">
                    <strong>{patient.phone}</strong>
                    <small>{patient.email || 'No email'}</small>
                  </td>
                  <td data-label="Visits">{patient.appointments.length}</td>
                  <td data-label="Last completed">
                    {formatDate(patient.appointments.find((item) => item.status === 'COMPLETED')?.completedAt)}
                  </td>
                  <td data-label="Actions">
                    <Link href={'/patients/' + patient.id} className="icon-link" aria-label={'Open ' + patient.fullName}>
                      <ChevronRight size={16} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!filtered.length && (
            <EmptyAdminState
              title="No patients yet"
              text="A patient record is created when an appointment is logged."
            />
          )}
        </div>
      </section>
    </div>
  )
}

export function PatientDetailView({
  data,
  onAction,
}: {
  data: Record<string, any>
  onAction: (id: string, action: string) => void
}) {
  const patient = data.patient as {
    id: string
    fullName: string
    phone: string
    email?: string
    appointments: AppointmentRecord[]
    payments: { amount: number; status: string; paymentMethod: string; createdAt: string }[]
  }
  if (!patient) {
    return (
      <div className="workspace-state">
        <h2>Patient not found.</h2>
        <Link href="/patients" className="admin-button admin-button-primary">Back to patients</Link>
      </div>
    )
  }

  const paidTotal =
    patient.payments?.filter((item) => item.status === 'PAID').reduce((sum, item) => sum + item.amount, 0) || 0

  return (
    <div>
      <Link href="/patients" className="back-link">
        <ArrowLeft size={15} /> Back to patients
      </Link>
      <WorkspaceHeader
        title={patient.fullName}
        description="Operational appointment history and contact details."
        action={
          <a className="admin-button admin-button-outline" href={'tel:' + patient.phone.replace(/\s/g, '')}>
            Call patient
          </a>
        }
      />
      <div className="patient-profile-grid">
        <section className="admin-card">
          <h3>Contact</h3>
          <div className="profile-contact">
            <span>{patient.phone}</span>
            <span>{patient.email || 'No email provided'}</span>
          </div>
          <p className="muted-copy">Access patient records only for clinic coordination.</p>
        </section>
        <section className="admin-card">
          <h3>Payments summary</h3>
          <div className="payment-total">{formatMoney(paidTotal)}</div>
          <span className="muted-copy">{patient.payments?.length || 0} recorded payments</span>
        </section>
      </div>
      <section className="admin-card table-card">
        <div className="table-meta">
          <strong>Appointment history</strong>
          <span>{patient.appointments.length} records</span>
        </div>
        <AppointmentTable appointments={patient.appointments} onAction={onAction} />
      </section>
    </div>
  )
}
