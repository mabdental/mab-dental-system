import { NextResponse } from 'next/server'
import { getManilaRangeBounds, isDateWithinManilaRange } from '@mab/shared'
import { reportsSnapshot } from '@mab/server'
import { ROLES_MANAGEMENT, requireRole, scopedBranchId } from '@/lib/rbac'

function escapeCell(value: unknown) {
  const raw = String(value ?? '')
  const neutralized = /^[=+\-@\t\r]/.test(raw) ? "'" + raw : raw
  return neutralized
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

export async function GET(request: Request) {
  const auth = requireRole(request, ROLES_MANAGEMENT)
  if (auth.response) return auth.response
  try {
    const url = new URL(request.url)
    const range = url.searchParams.get('range') || '30'
    const branchId = scopedBranchId(auth.session, url.searchParams.get('branchId')) || 'ALL'
    const status = url.searchParams.get('status') || 'ALL'
    const startParam = url.searchParams.get('start') || ''
    const endParam = url.searchParams.get('end') || ''
    const bounds = getManilaRangeBounds(range, startParam, endParam)
    const data = await reportsSnapshot(branchId === 'ALL' ? undefined : branchId)
    const appointments = (data.appointments || []).filter(
      (item) =>
        isDateWithinManilaRange(item.requestedStartAt, bounds) &&
        (branchId === 'ALL' || item.branch?.id === branchId || item.branchId === branchId) &&
        (status === 'ALL' || item.status === status),
    )
    const payments = (data.paymentRecords || []).filter(
      (item) =>
        isDateWithinManilaRange(item.createdAt, bounds) &&
        (branchId === 'ALL' || item.branch?.id === branchId || item.branchId === branchId),
    )
    const branchLabel =
      branchId === 'ALL'
        ? 'All branches'
        : data.branches?.find((item) => item.id === branchId)?.name || 'Selected branch'
    const rangeLabel =
      range === 'custom'
        ? `${startParam} to ${endParam}`
        : range === 'ALL'
          ? 'All time'
          : ({ '1': 'Last 1 day', '7': 'Last 7 days', '30': 'Last 30 days', '3m': 'Last 3 months', '6m': 'Last 6 months' }[range] || 'Selected period')
    const appointmentRows = appointments
      .map(
        (item) =>
          `<tr><td>Appointment</td><td>${escapeCell(item.publicCode)}</td><td>${escapeCell(item.patient?.fullName)}</td><td>${escapeCell(item.branch?.name)}</td><td>${escapeCell(item.service?.name || 'Consultation')}</td><td>${escapeCell(item.status)}</td><td>${escapeCell(item.requestedStartAt)}</td></tr>`,
      )
      .join('')
    const paymentRows = payments
      .map(
        (item) =>
          `<tr><td>Payment</td><td>${escapeCell(item.id)}</td><td>${escapeCell(item.patient?.fullName)}</td><td>${escapeCell(item.branch?.name)}</td><td>${escapeCell(item.paymentMethod)}</td><td>${escapeCell(item.status)}</td><td>${escapeCell(item.amount)}</td></tr>`,
      )
      .join('')
    const html = `<!doctype html><html><head><meta charset="utf-8"><style>body{font-family:Arial,sans-serif;color:#0b2847}table{border-collapse:collapse}th,td{border:1px solid #b8c1ca;padding:6px}th{background:#f1ece2;text-align:left}</style></head><body><h1>M.A.B. Dental Clinic operational report</h1><p>Range: ${escapeCell(rangeLabel)} (Asia/Manila) | Branch: ${escapeCell(branchLabel)} | Status: ${escapeCell(status)}</p><table><thead><tr><th>Type</th><th>Reference</th><th>Patient</th><th>Branch</th><th>Service / Method</th><th>Status</th><th>Date / Amount</th></tr></thead><tbody>${appointmentRows}${paymentRows}</tbody></table></body></html>`
    return new Response(html, {
      status: 200,
      headers: {
        'Content-Type': 'application/vnd.ms-excel; charset=utf-8',
        'Content-Disposition': `attachment; filename="mab-dental-report-${new Date().toISOString().slice(0, 10)}.xls"`,
        'Cache-Control': 'no-store',
      },
    })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to export report.' }, { status: 500 })
  }
}
