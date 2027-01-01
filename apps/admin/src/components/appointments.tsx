'use client'

import Link from 'next/link'
import { useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  ChevronRight,
  CreditCard,
  Plus,
  Search,
  X,
} from 'lucide-react'
import {
  APPOINTMENT_STATUSES,
  BRANCHES,
  BUSINESS,
  PAYMENT_METHODS,
  PAYMENT_STATUSES,
  SERVICES,
  getManilaDateString,
} from '@mab/shared'
import {
  AdminDialog,
  EmptyAdminState,
  MetricCard,
  StatusBadge,
  WorkspaceHeader,
  formatDate,
  formatMoney,
  requestJson,
  statusLabel,
  type AppointmentRecord,
} from './ui'

export function LogAppointmentDialog({
  onClose,
  onCreated,
}: {
  onClose: () => void
  onCreated: (message: string) => void
}) {
  const [fullName, setFullName] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [branchSlug, setBranchSlug] = useState(BRANCHES[0].slug)
  const [serviceSlug, setServiceSlug] = useState('consultation')
  const [date, setDate] = useState(() => {
    const d = new Date()
    d.setDate(d.getDate() + 1)
    while (d.getDay() === 0) d.setDate(d.getDate() + 1)
    return getManilaDateString(d)
  })
  const [time, setTime] = useState('10:00')
  const [initialStatus, setInitialStatus] = useState<'CONFIRMED' | 'PENDING_REVIEW'>('CONFIRMED')
  const [patientMessage, setPatientMessage] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setError('')
    const startAt = new Date(`${date}T${time}:00+08:00`)
    if (!date || !time || Number.isNaN(startAt.getTime())) {
      setError('Choose a valid local date and time.')
      return
    }
    setSaving(true)
    try {
      await requestJson('/api/appointments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName,
          phone,
          email: email || undefined,
          branchSlug,
          serviceSlug,
          requestedStartAt: startAt.toISOString(),
          initialStatus,
          patientMessage: patientMessage || undefined,
        }),
      })
      onCreated('Appointment logged.')
      onClose()
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to log appointment.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <AdminDialog
      title="Log appointment"
      description="Record a booking confirmed on Facebook, by phone, or as a walk-in."
      onClose={onClose}
    >
      <form className="modal-form" onSubmit={submit}>
        <div className="form-grid two">
          <label>
            Patient name
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </label>
          <label>
            Mobile number
            <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="09XX XXX XXXX" required />
          </label>
          <label>
            Email (optional)
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>
          <label>
            Initial status
            <select value={initialStatus} onChange={(e) => setInitialStatus(e.target.value as 'CONFIRMED' | 'PENDING_REVIEW')}>
              <option value="CONFIRMED">Confirmed</option>
              <option value="PENDING_REVIEW">Pending review</option>
            </select>
          </label>
          <label>
            Branch
            <select value={branchSlug} onChange={(e) => setBranchSlug(e.target.value)}>
              {BRANCHES.map((branch) => (
                <option key={branch.id} value={branch.slug}>{branch.name}</option>
              ))}
            </select>
          </label>
          <label>
            Service
            <select value={serviceSlug} onChange={(e) => setServiceSlug(e.target.value)}>
              <option value="consultation">Free consultation / assessment</option>
              {SERVICES.map((service) => (
                <option key={service.id} value={service.slug}>{service.name}</option>
              ))}
            </select>
          </label>
          <label>
            Date
            <input type="date" min={getManilaDateString()} value={date} onChange={(e) => setDate(e.target.value)} required />
          </label>
          <label>
            Time (Asia/Manila)
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} required />
          </label>
        </div>
        <label>
          Notes (optional)
          <input value={patientMessage} onChange={(e) => setPatientMessage(e.target.value)} placeholder="e.g. Confirmed via Facebook" />
        </label>
        {error && <div className="admin-error" role="alert">{error}</div>}
        <div className="modal-actions">
          <button type="button" className="admin-button admin-button-quiet" onClick={onClose}>Cancel</button>
          <button type="submit" className="admin-button admin-button-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save appointment'}
          </button>
        </div>
      </form>
    </AdminDialog>
  )
}

export function DashboardView({
  data,
  onAction,
  onLogAppointment,
}: {
  data: Record<string, any>
  onAction: (id: string, action: string) => void
  onLogAppointment: () => void
}) {
  const counts = data.snapshot?.counts || {}
  const pending = (data.pending || []) as AppointmentRecord[]
  return (
    <div>
      <WorkspaceHeader
        title="Clinic overview."
        description="Today's visits, pending reviews, payments, and branch stock at a glance."
        action={
          <div className="header-button-group">
            <button type="button" className="admin-button admin-button-outline" onClick={onLogAppointment}>
              <Plus size={16} /> Log appointment
            </button>
            <Link className="admin-button admin-button-primary" href="/appointments">
              All appointments <ArrowRight size={15} />
            </Link>
          </div>
        }
      />
      <div className="metric-grid">
        <MetricCard label="Today's visits" value={counts.today || 0} detail="All statuses" />
        <MetricCard label="Pending review" value={counts.pending || 0} detail="Awaiting confirmation" tone="gold" />
        <MetricCard label="Confirmed today" value={counts.confirmed || 0} detail="On the schedule" tone="green" />
        <MetricCard label="Completed today" value={counts.completed || 0} detail="Finished visits" tone="soft" />
        <MetricCard label="Checked in" value={counts.checkedIn || 0} detail="Arrived at clinic" tone="soft" />
        <MetricCard label="No shows" value={counts.noShow || 0} detail="Today's records" tone="soft" />
        <MetricCard label="Paid today" value={formatMoney(counts.payments || 0)} detail="Paid status only" tone="soft" />
        <MetricCard label="Low stock" value={counts.lowStock || 0} detail="At reorder level" tone="gold" />
      </div>
      <div className="dashboard-columns">
        <section className="admin-card">
          <div className="card-heading">
            <h2>Needs your review</h2>
            <Link href="/appointments?status=PENDING_REVIEW" className="text-link">
              See all <ArrowRight size={14} />
            </Link>
          </div>
          {pending.length ? (
            <div className="compact-list">
              {pending.map((appointment) => (
                <div className="compact-row" key={appointment.id}>
                  <div>
                    <strong>{appointment.patient?.fullName || 'Patient request'}</strong>
                    <span>{appointment.service?.name || 'Consultation'} · {appointment.branch?.name}</span>
                    <small>{formatDate(appointment.requestedStartAt)}</small>
                  </div>
                  <div className="row-actions">
                    <StatusBadge status={appointment.status} />
                    <button
                      type="button"
                      className="admin-button admin-button-small admin-button-primary"
                      onClick={() => onAction(appointment.id, 'confirm')}
                    >
                      Confirm
                    </button>
                    <Link className="icon-link" href={'/appointments/' + appointment.id} aria-label="Open appointment">
                      <ChevronRight size={16} />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyAdminState
              title="No pending requests"
              text="Log appointments confirmed via Facebook or phone to keep the schedule updated."
            />
          )}
        </section>
        <section className="admin-card">
          <div className="card-heading">
            <h2>Today's flow</h2>
            <CalendarDays size={18} />
          </div>
          <div className="flow-list">
            <div><span className="flow-dot gold" /><span>Awaiting review</span><strong>{counts.pending || 0}</strong></div>
            <div><span className="flow-dot navy" /><span>Confirmed today</span><strong>{counts.confirmed || 0}</strong></div>
            <div><span className="flow-dot green" /><span>Completed today</span><strong>{counts.completed || 0}</strong></div>
            <div><span className="flow-dot muted" /><span>Low-stock alerts</span><strong>{counts.lowStock || 0}</strong></div>
          </div>
          <Link href="/calendar" className="admin-inline-link">
            Open calendar <ArrowRight size={14} />
          </Link>
        </section>
      </div>
    </div>
  )
}

export function AppointmentsView({
  data,
  onAction,
  onLogAppointment,
  initialStatus = 'ALL',
  initialBranchId = 'ALL',
}: {
  data: Record<string, any>
  onAction: (id: string, action: string) => void
  onLogAppointment: () => void
  initialStatus?: string
  initialBranchId?: string
}) {
  const [query, setQuery] = useState('')
  const [status, setStatus] = useState(
    initialStatus && ['ALL', ...APPOINTMENT_STATUSES].includes(initialStatus) ? initialStatus : 'ALL',
  )
  const [branchId, setBranchId] = useState(initialBranchId || 'ALL')

  const appointments = ((data.appointments || []) as AppointmentRecord[]).filter((appointment) => {
    const haystack = [
      appointment.publicCode,
      appointment.patient?.fullName,
      appointment.patient?.phone,
      appointment.service?.name,
      appointment.branch?.name,
    ]
      .join(' ')
      .toLowerCase()
    return (
      (!query || haystack.includes(query.toLowerCase())) &&
      (status === 'ALL' || appointment.status === status) &&
      (branchId === 'ALL' || appointment.branch?.id === branchId || appointment.branchId === branchId)
    )
  })

  return (
    <div>
      <WorkspaceHeader
        title="Appointment inbox."
        description="Log bookings from Facebook or walk-ins, guard against slot overlaps, and track every visit."
        action={
          <div className="header-button-group">
            <button type="button" className="admin-button admin-button-primary" onClick={onLogAppointment}>
              <Plus size={16} /> Log appointment
            </button>
            <Link className="admin-button admin-button-outline" href="/calendar">
              <CalendarDays size={15} /> Calendar
            </Link>
          </div>
        }
      />
      <div className="filter-bar">
        <label className="search-field">
          <Search size={16} />
          <input
            placeholder="Search name, reference, or phone"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Filter by status">
          <option value="ALL">All statuses</option>
          {APPOINTMENT_STATUSES.map((item) => (
            <option key={item} value={item}>{statusLabel(item)}</option>
          ))}
        </select>
        <select value={branchId} onChange={(event) => setBranchId(event.target.value)} aria-label="Filter by branch">
          <option value="ALL">All branches</option>
          {BRANCHES.map((branch) => (
            <option key={branch.id} value={branch.id}>{branch.name}</option>
          ))}
        </select>
      </div>
      <section className="admin-card table-card">
        <div className="table-meta">
          <span><strong>{appointments.length}</strong> records</span>
          <span>All times in {BUSINESS.timezone}</span>
        </div>
        <AppointmentTable appointments={appointments} onAction={onAction} />
      </section>
    </div>
  )
}

export function AppointmentTable({
  appointments,
  onAction,
}: {
  appointments: AppointmentRecord[]
  onAction?: (id: string, action: string) => void
}) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>Reference</th>
            <th>Patient</th>
            <th>Branch / service</th>
            <th>Schedule</th>
            <th>Status</th>
            <th><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {appointments.map((appointment) => (
            <tr key={appointment.id}>
              <td data-label="Reference">
                <Link className="table-primary" href={'/appointments/' + appointment.id}>{appointment.publicCode}</Link>
                <small>{appointment.source === 'STAFF' ? 'Logged by staff' : 'Online request'}</small>
              </td>
              <td data-label="Patient">
                <strong>{appointment.patient?.fullName || '—'}</strong>
                <small>{appointment.patient?.phone || '—'}</small>
              </td>
              <td data-label="Branch / service">
                <strong>{appointment.branch?.name || '—'}</strong>
                <small>{appointment.service?.name || 'Consultation'}</small>
              </td>
              <td data-label="Schedule">
                <strong>{formatDate(appointment.confirmedStartAt || appointment.requestedStartAt)}</strong>
                <small>{appointment.durationMinutes} min</small>
              </td>
              <td data-label="Status">
                <StatusBadge status={appointment.status} />
              </td>
              <td data-label="Actions">
                <div className="row-actions">
                  {onAction && <ActionButtons appointment={appointment} onAction={onAction} />}
                  <Link href={'/appointments/' + appointment.id} className="icon-link" aria-label={'Open ' + appointment.publicCode}>
                    <ChevronRight size={16} />
                  </Link>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!appointments.length && (
        <EmptyAdminState title="No appointments match these filters" text="Try another status or log a new visit." />
      )}
    </div>
  )
}

function ActionButtons({
  appointment,
  onAction,
}: {
  appointment: AppointmentRecord
  onAction: (id: string, action: string) => void
}) {
  if (appointment.status === 'PENDING_REVIEW' || appointment.status === 'RESCHEDULE_PROPOSED') {
    return (
      <>
        <button
          type="button"
          className="admin-button admin-button-small admin-button-primary"
          onClick={() => onAction(appointment.id, 'confirm')}
        >
          Confirm
        </button>
        <button
          type="button"
          className="icon-link"
          onClick={() => onAction(appointment.id, 'suggest')}
          aria-label="Suggest a new time"
        >
          <CalendarDays size={15} />
        </button>
      </>
    )
  }
  if (appointment.status === 'CONFIRMED') {
    return (
      <>
        <button
          type="button"
          className="admin-button admin-button-small admin-button-primary"
          onClick={() => onAction(appointment.id, 'check-in')}
        >
          Check in
        </button>
        <button
          type="button"
          className="icon-link"
          onClick={() => onAction(appointment.id, 'no-show')}
          aria-label="Mark no show"
        >
          <X size={15} />
        </button>
      </>
    )
  }
  if (appointment.status === 'CHECKED_IN') {
    return (
      <button
        type="button"
        className="admin-button admin-button-small admin-button-primary"
        onClick={() => onAction(appointment.id, 'start-treatment')}
      >
        Start
      </button>
    )
  }
  if (appointment.status === 'IN_TREATMENT') {
    return (
      <button
        type="button"
        className="admin-button admin-button-small admin-button-primary"
        onClick={() => onAction(appointment.id, 'complete')}
      >
        Complete
      </button>
    )
  }
  return null
}

export function AppointmentDetailView({
  data,
  onAction,
  onRefresh,
}: {
  data: Record<string, any>
  onAction: (id: string, action: string) => void
  onRefresh: (message?: string) => void
}) {
  const appointment = data.appointment as AppointmentRecord
  const [paymentOpen, setPaymentOpen] = useState(false)
  const [paymentAmount, setPaymentAmount] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('Cash')
  const [paymentStatus, setPaymentStatus] = useState('PAID')
  const [referenceNumber, setReferenceNumber] = useState('')
  const [paymentError, setPaymentError] = useState('')

  if (!appointment) {
    return (
      <div className="workspace-state">
        <h2>Appointment not found.</h2>
        <Link href="/appointments" className="admin-button admin-button-primary">Back to appointments</Link>
      </div>
    )
  }

  const paymentTotal =
    appointment.payments?.filter((item) => item.status === 'PAID').reduce((sum, item) => sum + item.amount, 0) || 0

  async function recordPayment(event: React.FormEvent) {
    event.preventDefault()
    const amount = Number(paymentAmount)
    if (!Number.isFinite(amount) || amount <= 0) {
      setPaymentError('Enter a positive payment amount.')
      return
    }
    if (!appointment.patient?.id || !appointment.branch?.id) {
      setPaymentError('This appointment is missing its patient or branch link.')
      return
    }
    setPaymentError('')
    try {
      await requestJson('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          appointmentId: appointment.id,
          patientId: appointment.patient.id,
          branchId: appointment.branch.id,
          amount,
          paymentMethod,
          status: paymentStatus,
          referenceNumber: referenceNumber.trim() || undefined,
        }),
      })
      setPaymentOpen(false)
      setPaymentAmount('')
      setReferenceNumber('')
      onRefresh('Payment recorded.')
    } catch (caught) {
      setPaymentError(caught instanceof Error ? caught.message : 'Unable to record payment.')
    }
  }

  return (
    <>
      <div>
        <Link href="/appointments" className="back-link">
          <ArrowLeft size={15} /> Back to appointments
        </Link>
        <WorkspaceHeader
          title={appointment.patient?.fullName || 'Appointment'}
          description={`Reference ${appointment.publicCode}`}
          action={<StatusBadge status={appointment.status} />}
        />
        <div className="detail-grid">
          <section className="admin-card detail-main">
            <div className="detail-top">
              <div>
                <h2>{appointment.service?.name || 'Consultation / assessment'}</h2>
                <span className="muted-copy">
                  {appointment.source === 'STAFF' ? 'Logged by clinic staff' : 'Public request'}
                </span>
              </div>
              <div className="detail-actions">
                {appointment.status === 'PENDING_REVIEW' && (
                  <>
                    <button className="admin-button admin-button-primary" type="button" onClick={() => onAction(appointment.id, 'confirm')}>Confirm</button>
                    <button className="admin-button admin-button-outline" type="button" onClick={() => onAction(appointment.id, 'suggest')}>Suggest new time</button>
                    <button className="admin-button admin-button-quiet" type="button" onClick={() => onAction(appointment.id, 'decline')}>Decline</button>
                  </>
                )}
                {appointment.status === 'RESCHEDULE_PROPOSED' && (
                  <>
                    <button className="admin-button admin-button-primary" type="button" onClick={() => onAction(appointment.id, 'confirm')}>Confirm proposed time</button>
                    <button className="admin-button admin-button-outline" type="button" onClick={() => onAction(appointment.id, 'suggest')}>Propose another time</button>
                    <button className="admin-button admin-button-quiet" type="button" onClick={() => onAction(appointment.id, 'decline')}>Decline</button>
                    <button className="admin-button admin-button-quiet" type="button" onClick={() => onAction(appointment.id, 'cancel')}>Cancel</button>
                  </>
                )}
                {appointment.status === 'CONFIRMED' && (
                  <>
                    <button className="admin-button admin-button-primary" type="button" onClick={() => onAction(appointment.id, 'check-in')}>Check in</button>
                    <button className="admin-button admin-button-outline" type="button" onClick={() => onAction(appointment.id, 'reschedule')}>Reschedule</button>
                    <button className="admin-button admin-button-quiet" type="button" onClick={() => onAction(appointment.id, 'no-show')}>No show</button>
                    <button className="admin-button admin-button-quiet" type="button" onClick={() => onAction(appointment.id, 'cancel')}>Cancel</button>
                  </>
                )}
                {appointment.status === 'CHECKED_IN' && (
                  <>
                    <button className="admin-button admin-button-primary" type="button" onClick={() => onAction(appointment.id, 'start-treatment')}>Start treatment</button>
                    <button className="admin-button admin-button-quiet" type="button" onClick={() => onAction(appointment.id, 'cancel')}>Cancel</button>
                  </>
                )}
                {appointment.status === 'IN_TREATMENT' && (
                  <button className="admin-button admin-button-primary" type="button" onClick={() => onAction(appointment.id, 'complete')}>Complete treatment</button>
                )}
              </div>
            </div>

            <div className="detail-facts">
              <div><span>Preferred schedule</span><strong>{formatDate(appointment.requestedStartAt)}</strong></div>
              <div><span>Confirmed / proposed</span><strong>{formatDate(appointment.confirmedStartAt)}</strong></div>
              <div><span>Branch</span><strong>{appointment.branch?.name || '—'}</strong></div>
              <div><span>Duration</span><strong>{appointment.durationMinutes} min</strong></div>
            </div>

            {(appointment.concernText || appointment.patientMessage) && (
              <div className="detail-message">
                {appointment.concernText && (
                  <p><strong>Concern:</strong> {appointment.concernText}</p>
                )}
                {appointment.patientMessage && (
                  <p><strong>Note:</strong> {appointment.patientMessage}</p>
                )}
              </div>
            )}

            <div className="timeline">
              <h3>Status history</h3>
              {(appointment.statusHistory || []).map((item) => (
                <div className="timeline-row" key={item.id}>
                  <span className="timeline-dot" />
                  <div>
                    <strong>{statusLabel(item.toStatus)}</strong>
                    <small>{formatDate(item.createdAt)}{item.note ? ' · ' + item.note : ''}</small>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <aside className="detail-side">
            <section className="admin-card">
              <h3>{appointment.patient?.fullName || '—'}</h3>
              <a href={'tel:' + (appointment.patient?.phone || '').replace(/\s/g, '')}>{appointment.patient?.phone || '—'}</a>
              {appointment.patient?.email && <a href={'mailto:' + appointment.patient.email}>{appointment.patient.email}</a>}
              {appointment.patient?.id && (
                <Link className="admin-inline-link" href={'/patients/' + appointment.patient.id}>
                  Open patient profile <ArrowRight size={14} />
                </Link>
              )}
            </section>
            <section className="admin-card">
              <div className="payment-total">{formatMoney(paymentTotal)}</div>
              <span className="muted-copy">Recorded as paid</span>
              <button
                className="admin-button admin-button-outline admin-button-wide"
                type="button"
                onClick={() => {
                  setPaymentError('')
                  setPaymentOpen(true)
                }}
              >
                <CreditCard size={15} /> Record payment
              </button>
            </section>
          </aside>
        </div>
      </div>

      {paymentOpen && (
        <AdminDialog
          title="Record payment"
          description="Store an operational payment record without card details."
          onClose={() => setPaymentOpen(false)}
        >
          <form className="modal-form" onSubmit={recordPayment}>
            <label>
              Amount (PHP)
              <input type="number" min="0.01" step="0.01" value={paymentAmount} onChange={(e) => setPaymentAmount(e.target.value)} autoFocus required />
            </label>
            <div className="form-grid two">
              <label>
                Payment method
                <select value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                  {PAYMENT_METHODS.map((method) => (
                    <option key={method} value={method}>{method}</option>
                  ))}
                </select>
              </label>
              <label>
                Status
                <select value={paymentStatus} onChange={(e) => setPaymentStatus(e.target.value)}>
                  {PAYMENT_STATUSES.map((st) => (
                    <option key={st} value={st}>{statusLabel(st)}</option>
                  ))}
                </select>
              </label>
            </div>
            <label>
              Reference number (optional)
              <input value={referenceNumber} onChange={(e) => setReferenceNumber(e.target.value)} placeholder="GCash / Bank ref #" />
            </label>
            {paymentError && <div className="admin-error" role="alert">{paymentError}</div>}
            <div className="modal-actions">
              <button type="button" className="admin-button admin-button-quiet" onClick={() => setPaymentOpen(false)}>Cancel</button>
              <button type="submit" className="admin-button admin-button-primary">Save payment</button>
            </div>
          </form>
        </AdminDialog>
      )}
    </>
  )
}
