'use client'

import { useState } from 'react'
import { Check, ShieldCheck } from 'lucide-react'
import type { Branch } from '@mab/shared'
import { WorkspaceHeader, formatMoney, requestJson } from './ui'

type ServiceItem = {
  id: string
  name: string
  category: string
  shortDescription: string
  longDescription?: string
  defaultDurationMinutes: number
  isActive: boolean
  isFeatured?: boolean
  price: number | null
}

export function ServicesView({
  data,
  onRefresh,
  onError,
}: {
  data: Record<string, any>
  onRefresh: (message?: string) => void
  onError: (message: string) => void
}) {
  const services = (data.services || []) as ServiceItem[]
  const [editing, setEditing] = useState<ServiceItem | null>(null)
  const [formError, setFormError] = useState('')

  async function toggle(service: ServiceItem) {
    try {
      await requestJson('/api/services/' + service.id, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isActive: !service.isActive }),
      })
      onRefresh('Service availability updated.')
    } catch (caught) {
      onError(caught instanceof Error ? caught.message : 'Unable to update service.')
    }
  }

  async function saveEdit(event: React.FormEvent) {
    event.preventDefault()
    if (!editing) return
    setFormError('')
    try {
      await requestJson('/api/services/' + editing.id, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(editing),
      })
      setEditing(null)
      onRefresh('Service details updated.')
    } catch (caught) {
      setFormError(caught instanceof Error ? caught.message : 'Unable to update service.')
    }
  }

  return (
    <div>
      <WorkspaceHeader
        title="Care catalog."
        description="Updates here reflect directly on the public website."
      />
      {editing && (
        <form className="admin-card service-edit-form" onSubmit={saveEdit}>
          <div className="card-heading">
            <h2>Edit {editing.name}</h2>
            <button type="button" className="admin-button admin-button-quiet" onClick={() => setEditing(null)}>
              Cancel
            </button>
          </div>
          <div className="form-grid two">
            <label>
              Service name
              <input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} required />
            </label>
            <label>
              Category
              <input value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })} required />
            </label>
            <label>
              Short description
              <input value={editing.shortDescription} onChange={(e) => setEditing({ ...editing, shortDescription: e.target.value })} required />
            </label>
            <label>
              Duration (minutes)
              <input type="number" min="15" max="480" value={editing.defaultDurationMinutes} onChange={(e) => setEditing({ ...editing, defaultDurationMinutes: Number(e.target.value) })} required />
            </label>
            <label>
              Price (PHP, optional)
              <input
                type="number"
                min="0"
                step="0.01"
                value={editing.price ?? ''}
                onChange={(e) => setEditing({ ...editing, price: e.target.value === '' ? null : Number(e.target.value) })}
              />
            </label>
            <label className="field-full">
              Long description
              <textarea rows={4} value={editing.longDescription || ''} onChange={(e) => setEditing({ ...editing, longDescription: e.target.value })} required />
            </label>
          </div>
          <div className="checkbox-row">
            <label className="service-check">
              <input
                type="checkbox"
                checked={editing.isActive}
                onChange={(e) => setEditing({ ...editing, isActive: e.target.checked })}
              />
              <span>Show on public website</span>
            </label>
            <label className="service-check">
              <input
                type="checkbox"
                checked={Boolean(editing.isFeatured)}
                onChange={(e) => setEditing({ ...editing, isFeatured: e.target.checked })}
              />
              <span>Feature on home page</span>
            </label>
          </div>
          {formError && <div className="admin-error" role="alert">{formError}</div>}
          <button className="admin-button admin-button-primary" type="submit">Save service</button>
        </form>
      )}
      <section className="admin-card table-card">
        <div className="table-meta">
          <span><strong>{services.length}</strong> services</span>
          <span>Live catalog synced to website</span>
        </div>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Service</th>
                <th>Category</th>
                <th>Duration</th>
                <th>Price</th>
                <th>Public</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {services.map((service) => (
                <tr key={service.id}>
                  <td data-label="Service">
                    <strong>{service.name}</strong>
                    <small>{service.shortDescription}</small>
                  </td>
                  <td data-label="Category">{service.category}</td>
                  <td data-label="Duration">{service.defaultDurationMinutes} min</td>
                  <td data-label="Price">{service.price === null ? 'Not published' : formatMoney(service.price)}</td>
                  <td data-label="Public">
                    <button
                      type="button"
                      className={'toggle-button' + (service.isActive ? ' on' : '')}
                      aria-pressed={service.isActive}
                      onClick={() => toggle(service)}
                    >
                      <span />{service.isActive ? 'Active' : 'Hidden'}
                    </button>
                  </td>
                  <td data-label="Actions">
                    <button
                      type="button"
                      className="admin-button admin-button-outline admin-button-small"
                      onClick={() => {
                        setFormError('')
                        setEditing(service)
                      }}
                    >
                      Edit
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <div className="admin-note">
        <ShieldCheck size={17} />
        <span>Keep descriptions dentist-assessment-safe and only publish verified pricing.</span>
      </div>
    </div>
  )
}

export function BranchesView({
  data,
  onRefresh,
}: {
  data: Record<string, any>
  onRefresh: (message?: string) => void
}) {
  const branches = (data.branches || []) as Branch[]
  return (
    <div>
      <WorkspaceHeader
        title="Branch directory."
        description="Manage verified Google Maps and review links without editing code."
      />
      <div className="branch-admin-grid">
        {branches.map((branch) => (
          <BranchAdminCard key={branch.id} branch={branch} onRefresh={onRefresh} />
        ))}
      </div>
    </div>
  )
}

function BranchAdminCard({
  branch,
  onRefresh,
}: {
  branch: Branch
  onRefresh: (message?: string) => void
}) {
  const [editing, setEditing] = useState(false)
  const [mapsUrl, setMapsUrl] = useState(branch.mapsUrl || '')
  const [reviewUrl, setReviewUrl] = useState(branch.googleReviewUrl || '')
  const [error, setError] = useState('')

  async function save() {
    setError('')
    try {
      await requestJson('/api/branches/' + branch.id, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mapsUrl: mapsUrl.trim(), googleReviewUrl: reviewUrl.trim() }),
      })
      setEditing(false)
      onRefresh('Branch links updated.')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to update branch.')
    }
  }

  return (
    <section className="admin-card branch-admin-card">
      <div className="branch-admin-heading">
        <div>
          <span className="muted-copy">{branch.shortName}</span>
          <h2>{branch.name}</h2>
        </div>
        {branch.isGoogleBusinessVerified ? (
          <span className="verified-chip"><Check size={12} /> Verified</span>
        ) : (
          <span className="pending-chip">Review profile pending</span>
        )}
      </div>
      <div className="branch-admin-facts">
        <span><strong>Address</strong>{branch.address}</span>
        <span><strong>Plus Code</strong>{branch.plusCode}</span>
        <span><strong>Smart</strong>{branch.smartPhone}</span>
        <span><strong>Globe</strong>{branch.globePhone}</span>
      </div>
      {branch.isGoogleBusinessVerified ? (
        <p className="admin-success"><Check size={15} /> {branch.shortName} Google review destination is configured.</p>
      ) : (
        <p className="admin-warning"><ShieldCheck size={15} /> Google review link stays hidden until this branch profile is verified.</p>
      )}
      {editing ? (
        <div className="branch-edit-form">
          <label>
            Google Maps URL
            <input value={mapsUrl} onChange={(e) => setMapsUrl(e.target.value)} placeholder="https://maps.app.goo.gl/..." />
          </label>
          <label>
            Google Review URL
            <input value={reviewUrl} onChange={(e) => setReviewUrl(e.target.value)} placeholder="Leave blank until verified" />
          </label>
          {error && <div className="admin-error" role="alert">{error}</div>}
          <div className="detail-actions">
            <button className="admin-button admin-button-primary" type="button" onClick={save}>Save links</button>
            <button className="admin-button admin-button-quiet" type="button" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </div>
      ) : (
        <button type="button" className="admin-button admin-button-outline" onClick={() => setEditing(true)}>
          Edit map &amp; review links
        </button>
      )}
    </section>
  )
}
