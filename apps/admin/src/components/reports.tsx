'use client'

import { useMemo, useState } from 'react'
import { FileText } from 'lucide-react'
import {
  APPOINTMENT_STATUSES,
  BRANCHES,
  getManilaRangeBounds,
  isDateWithinManilaRange,
} from '@mab/shared'
import { MetricCard, WorkspaceHeader, formatMoney, statusLabel, type AppointmentRecord } from './ui'

export function ReportsView({ data }: { data: Record<string, any> }) {
  const [range, setRange] = useState('30')
  const [branchId, setBranchId] = useState('ALL')
  const [status, setStatus] = useState('ALL')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')
  const [exportError, setExportError] = useState('')

  const appointments = (data.appointments || []) as AppointmentRecord[]
  const payments = (data.paymentRecords || []) as {
    id: string
    patientId: string
    branchId?: string
    amount: number
    paymentMethod: string
    status: string
    createdAt: string
    paidAt?: string
    patient?: { fullName: string }
    branch?: { id: string; name: string }
  }[]
  const branches = (data.branches || BRANCHES) as typeof BRANCHES

  const filtered = useMemo(() => {
    const bounds = getManilaRangeBounds(range, customStart, customEnd)
    const matchesBranch = (id?: string) => branchId === 'ALL' || id === branchId
    const appointmentRows = appointments.filter(
      (item) =>
        isDateWithinManilaRange(item.requestedStartAt, bounds) &&
        matchesBranch(item.branch?.id || item.branchId) &&
        (status === 'ALL' || item.status === status),
    )
    const paymentRows = payments.filter(
      (item) =>
        isDateWithinManilaRange(item.createdAt, bounds) &&
        matchesBranch(item.branch?.id || item.branchId),
    )
    return { appointmentRows, paymentRows }
  }, [appointments, payments, branchId, range, status, customStart, customEnd])

  function exportExcel() {
    setExportError('')
    if (range === 'custom' && (!customStart || !customEnd)) {
      setExportError('Choose both a start and end date before exporting.')
      return
    }
    const params = new URLSearchParams({ range, branchId, status })
    if (range === 'custom') {
      params.set('start', customStart)
      params.set('end', customEnd)
    }
    const anchor = document.createElement('a')
    anchor.href = '/api/reports/export?' + params.toString()
    anchor.download = 'mab-dental-report-' + new Date().toISOString().slice(0, 10) + '.xls'
    document.body.appendChild(anchor)
    anchor.click()
    anchor.remove()
  }

  const summary = {
    pending: filtered.appointmentRows.filter((item) => item.status === 'PENDING_REVIEW').length,
    confirmed: filtered.appointmentRows.filter((item) => item.status === 'CONFIRMED').length,
    completed: filtered.appointmentRows.filter((item) => item.status === 'COMPLETED').length,
    noShow: filtered.appointmentRows.filter((item) => item.status === 'NO_SHOW').length,
    payments: filtered.paymentRows
      .filter((item) => item.status === 'PAID')
      .reduce((sum, item) => sum + item.amount, 0),
  }

  return (
    <div>
      <WorkspaceHeader
        title="Operational reporting."
        description="Filtered in Asia/Manila time to match Excel exports exactly."
        action={
          <button className="admin-button admin-button-primary" type="button" onClick={exportExcel}>
            Export Excel
          </button>
        }
      />
      <div className="report-filters">
        <label>
          Period
          <select value={range} onChange={(e) => setRange(e.target.value)}>
            <option value="1">Last 1 day</option>
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="3m">Last 3 months</option>
            <option value="6m">Last 6 months</option>
            <option value="ALL">All time</option>
            <option value="custom">Custom range</option>
          </select>
        </label>
        <label>
          Branch
          <select value={branchId} onChange={(e) => setBranchId(e.target.value)}>
            <option value="ALL">All branches</option>
            {branches.map((branch) => (
              <option value={branch.id} key={branch.id}>{branch.name}</option>
            ))}
          </select>
        </label>
        <label>
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="ALL">All statuses</option>
            {APPOINTMENT_STATUSES.map((item) => (
              <option value={item} key={item}>{statusLabel(item)}</option>
            ))}
          </select>
        </label>
        {range === 'custom' && (
          <>
            <label>
              From
              <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} />
            </label>
            <label>
              To
              <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} />
            </label>
          </>
        )}
      </div>
      {exportError && <div className="admin-error" role="alert" style={{ marginBottom: '1rem' }}>{exportError}</div>}
      <div className="metric-grid">
        <MetricCard label="Pending" value={summary.pending} detail={`${filtered.appointmentRows.length} filtered appointments`} tone="gold" />
        <MetricCard label="Confirmed" value={summary.confirmed} detail="Filtered schedule" />
        <MetricCard label="Completed" value={summary.completed} detail="Filtered visits" tone="green" />
        <MetricCard label="No shows" value={summary.noShow} detail="Filtered records" tone="soft" />
        <MetricCard label="Paid total" value={formatMoney(summary.payments)} detail={`${filtered.paymentRows.length} filtered payments`} tone="soft" />
      </div>
      <section className="admin-card">
        <div className="card-heading">
          <h2>Activity by branch</h2>
          <FileText size={18} />
        </div>
        <div className="report-branch-grid">
          {branches.map((branch) => {
            const rows = filtered.appointmentRows.filter((item) => item.branch?.id === branch.id || item.branchId === branch.id)
            const branchPayments = filtered.paymentRows
              .filter((item) => (item.branch?.id === branch.id || item.branchId === branch.id) && item.status === 'PAID')
              .reduce((sum, item) => sum + item.amount, 0)
            return (
              <div className="report-branch-card" key={branch.id}>
                <h3>{branch.name}</h3>
                <div>
                  <span>Appointments<strong>{rows.length}</strong></span>
                  <span>Completed<strong>{rows.filter((item) => item.status === 'COMPLETED').length}</strong></span>
                  <span>Paid<strong>{formatMoney(branchPayments)}</strong></span>
                </div>
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
