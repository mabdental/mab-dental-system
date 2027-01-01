import { NextResponse } from 'next/server'
import { dashboardSnapshotData, listAppointments } from '@mab/server'
import { ROLES_OPERATIONS, requireRole, scopedBranchId } from '@/lib/rbac'

export async function GET(request: Request) {
  const auth = requireRole(request, ROLES_OPERATIONS)
  if (auth.response) return auth.response
  try {
    const branchId = scopedBranchId(auth.session, new URL(request.url).searchParams.get('branchId'))
    const [snapshot, pending] = await Promise.all([
      dashboardSnapshotData(branchId),
      listAppointments({ status: 'PENDING_REVIEW', branchId }),
    ])
    return NextResponse.json({ snapshot, pending: pending.slice(0, 8) })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to load dashboard.' }, { status: 500 })
  }
}
