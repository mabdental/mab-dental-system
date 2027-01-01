'use client'

import { useEffect, useRef } from 'react'
import { ClipboardList, X } from 'lucide-react'
import { BUSINESS, type AppointmentStatus, type Role } from '@mab/shared'

export type PageKind =
  | 'dashboard'
  | 'appointments'
  | 'appointment-detail'
  | 'calendar'
  | 'patients'
  | 'patient-detail'
  | 'staff'
  | 'services'
  | 'branches'
  | 'billing'
  | 'inventory'
  | 'reports'
  | 'settings'

export type SessionProfile = {
  userId?: string
  email: string
  role: Role
  branchId?: string
}

export type AppointmentRecord = {
  id: string
  publicCode: string
  status: AppointmentStatus
  branchId: string
  requestedStartAt: string
  confirmedStartAt?: string
  durationMinutes: number
  source?: 'PUBLIC' | 'STAFF'
  createdAt?: string
  completedAt?: string
  patient?: { id: string; fullName: string; phone: string; email?: string }
  branch?: { id: string; name: string; slug: string }
  service?: { id?: string; name: string; slug: string }
  payments?: { id?: string; amount: number; status: string; paymentMethod?: string }[]
  statusHistory?: { id: string; fromStatus?: AppointmentStatus; toStatus: AppointmentStatus; note?: string; createdAt: string }[]
  patientMessage?: string
  concernText?: string
}

export async function requestJson<T>(url: string, init?: RequestInit) {
  const response = await fetch(url, init)
  const body = await response.json().catch(() => ({}))
  if (!response.ok) throw new Error(body.error || 'The request could not be completed.')
  return body as T
}

export function formatDate(value?: string) {
  if (!value) return '—'
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: BUSINESS.timezone,
  }).format(date)
}

export function formatMoney(value: number) {
  return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(value)
}

export function statusLabel(status: string) {
  return status
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/(^|\s)\S/g, (letter) => letter.toUpperCase())
}

export function AdminDialog({
  title,
  description,
  children,
  onClose,
}: {
  title: string
  description: string
  children: React.ReactNode
  onClose: () => void
}) {
  const titleId = 'admin-dialog-title'
  const dialogRef = useRef<HTMLElement>(null)

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    dialogRef.current?.focus()
    return () => {
      window.removeEventListener('keydown', onKeyDown)
      previous?.focus()
    }
  }, [onClose])

  return (
    <div className="admin-modal-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        ref={dialogRef}
        tabIndex={-1}
        className="admin-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="modal-heading">
          <div>
            <h2 id={titleId}>{title}</h2>
            <p>{description}</p>
          </div>
          <button
            type="button"
            className="admin-button admin-button-quiet modal-close"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>
        {children}
      </section>
    </div>
  )
}

export function WorkspaceHeader({
  title,
  description,
  action,
}: {
  eyebrow?: string
  title: string
  description?: string
  action?: React.ReactNode
}) {
  return (
    <div className="workspace-header">
      <div>
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {action}
    </div>
  )
}

export function MetricCard({
  label,
  value,
  detail,
  tone = 'navy',
}: {
  label: string
  value: string | number
  detail: string
  tone?: string
}) {
  return (
    <div className={'metric-card metric-' + tone}>
      <span>{label}</span>
      <strong>{value}</strong>
      <small>{detail}</small>
    </div>
  )
}

export function StatusBadge({ status }: { status: string }) {
  const tone =
    status === 'PENDING_REVIEW' || status === 'RESCHEDULE_PROPOSED' || status === 'PARTIAL'
      ? 'gold'
      : ['CONFIRMED', 'CHECKED_IN', 'COMPLETED', 'PAID', 'ACTIVE'].includes(status)
        ? 'green'
        : ['CANCELLED', 'DECLINED', 'NO_SHOW', 'VOID', 'REFUNDED', 'INACTIVE'].includes(status)
          ? 'red'
          : 'navy'
  return <span className={'status-badge status-' + tone}>{statusLabel(status)}</span>
}

export function EmptyAdminState({ title, text }: { title: string; text: string }) {
  return (
    <div className="empty-admin">
      <ClipboardList size={22} />
      <h3>{title}</h3>
      <p>{text}</p>
    </div>
  )
}
