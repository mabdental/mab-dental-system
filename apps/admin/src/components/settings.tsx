'use client'

import { useEffect, useState } from 'react'
import { Check, Mail, Send, ShieldCheck } from 'lucide-react'
import { BUSINESS, type Role } from '@mab/shared'
import { EmptyAdminState, StatusBadge, WorkspaceHeader, requestJson, statusLabel } from './ui'
import { useAdminSession } from './shell'

const roleDescriptions: { role: Role; description: string }[] = [
  { role: 'SUPER_ADMIN', description: 'Full clinic operations, staff access, and configuration.' },
  { role: 'BRANCH_MANAGER', description: 'Assigned branch appointments, catalog, reports, inventory, and billing.' },
  { role: 'RECEPTIONIST', description: 'Assigned branch appointments, calendar, check-in, and patient directory.' },
  { role: 'DENTIST', description: 'Assigned schedule and treatment status updates.' },
  { role: 'CASHIER', description: 'Payment records for assigned branch visits.' },
  { role: 'INVENTORY_STAFF', description: 'Inventory items and assigned branch stock movements.' },
]

export function StaffView({ data }: { data: Record<string, any> }) {
  const staff = (data.staff || []) as { id: string; fullName: string; email: string; role: Role; isActive: boolean }[]
  return (
    <div>
      <WorkspaceHeader
        title="Staff and roles."
        description="Role permissions are enforced by every admin API route."
      />
      <section className="admin-card">
        <div className="card-heading">
          <h2>{staff.length ? `${staff.length} staff profiles` : 'No staff profiles in local mode'}</h2>
          <ShieldCheck size={18} />
        </div>
        {staff.length ? (
          <div className="staff-list">
            {staff.map((member) => (
              <div className="staff-row" key={member.id}>
                <div>
                  <strong>{member.fullName}</strong>
                  <span>{member.email}</span>
                </div>
                <StatusBadge status={member.role} />
                <span className={member.isActive ? 'active-label' : 'muted-copy'}>
                  {member.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <EmptyAdminState
            title="Local staff directory is empty"
            text="Configure Supabase Auth and staff profiles before production use."
          />
        )}
      </section>
      <section className="role-grid">
        {roleDescriptions.map((item) => (
          <div className="role-card" key={item.role}>
            <span>{statusLabel(item.role)}</span>
            <p>{item.description}</p>
          </div>
        ))}
      </section>
    </div>
  )
}

export function SettingsView() {
  const { dataMode, profile } = useAdminSession()
  const [brevo, setBrevo] = useState<{ configured: boolean; senderEmail: string | null; senderName: string } | null>(null)
  const [recipient, setRecipient] = useState('')
  const [emailState, setEmailState] = useState('')
  const [emailError, setEmailError] = useState('')
  const [sending, setSending] = useState(false)

  useEffect(() => {
    if (profile?.role !== 'SUPER_ADMIN') return
    requestJson<{ configured: boolean; senderEmail: string | null; senderName: string }>('/api/email/test')
      .then(setBrevo)
      .catch(() => setBrevo(null))
  }, [profile?.role])

  async function sendTest(event: React.FormEvent) {
    event.preventDefault()
    setEmailState('')
    setEmailError('')
    setSending(true)
    try {
      await requestJson('/api/email/test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ recipient }),
      })
      setEmailState('Test email accepted by Brevo.')
    } catch (caught) {
      setEmailError(caught instanceof Error ? caught.message : 'Unable to send the Brevo test.')
    } finally {
      setSending(false)
    }
  }

  return (
    <div>
      <WorkspaceHeader
        title="Clinic settings."
        description="Verified clinic facts and operational safeguards."
      />
      <section className="admin-card settings-card">
        <div className="settings-row">
          <div>
            <h2>{BUSINESS.name}</h2>
            <span className="muted-copy">Locked to verified clinic identity.</span>
          </div>
          <span className="locked-tag"><ShieldCheck size={14} /> Locked</span>
        </div>
        <div className="settings-grid">
          <div><span>Timezone</span><strong>{BUSINESS.timezone}</strong></div>
          <div><span>Consultation</span><strong>{BUSINESS.consultation}</strong></div>
          <div><span>Monday–Saturday</span><strong>{BUSINESS.hours.weekday}</strong></div>
          <div><span>Sunday</span><strong>{BUSINESS.hours.sunday}</strong></div>
          <div><span>Data mode</span><strong>{dataMode === 'supabase' ? 'Supabase Postgres' : 'Local file store'}</strong></div>
          <div><span>Public sign-up</span><strong>Disabled</strong></div>
        </div>
      </section>

      {profile?.role === 'SUPER_ADMIN' && (
        <section className="admin-card email-settings-card">
          <div className="card-heading">
            <div>
              <h2>Brevo email delivery</h2>
              <p className="muted-copy">Send a synthetic preview email without modifying patient records.</p>
            </div>
            <Mail size={20} />
          </div>
          <div className="email-provider-status">
            <span className={'status-dot' + (brevo?.configured ? ' status-dot-green' : '')} />
            <div>
              <strong>{brevo?.configured ? 'Configured' : 'Not configured locally'}</strong>
              <small>{brevo?.senderEmail ? `Sender: ${brevo.senderName} <${brevo.senderEmail}>` : 'Add BREVO_API_KEY and BREVO_SENDER_EMAIL in your environment.'}</small>
            </div>
          </div>
          <form className="email-test-form" onSubmit={sendTest}>
            <label>
              Test recipient
              <input
                type="email"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="your-inbox@example.com"
                required
              />
            </label>
            <button className="admin-button admin-button-primary" type="submit" disabled={sending || !brevo?.configured}>
              {sending ? 'Sending…' : 'Send test'} <Send size={15} />
            </button>
          </form>
          {emailState && <div className="admin-success" role="status"><Check size={15} /> {emailState}</div>}
          {emailError && <div className="admin-error" role="alert">{emailError}</div>}
        </section>
      )}
    </div>
  )
}
