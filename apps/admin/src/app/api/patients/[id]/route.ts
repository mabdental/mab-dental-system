import { NextResponse } from 'next/server'
import { getPatient } from '@mab/server'
import { ROLES_PATIENTS, canAccessBranch, requireRole } from '@/lib/rbac'

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireRole(request, ROLES_PATIENTS)
  if (auth.response) return auth.response
  try {
    const patient = await getPatient((await params).id)
    if (!patient) return NextResponse.json({ error: 'Patient not found.' }, { status: 404 })
    if (
      auth.session.role !== 'SUPER_ADMIN' &&
      auth.session.branchId &&
      !canAccessBranch(auth.session, patient.preferredBranchId) &&
      !patient.appointments.some((appt) => appt.branchId === auth.session.branchId)
    ) {
      return NextResponse.json({ error: 'You do not have access to this patient record.' }, { status: 403 })
    }
    return NextResponse.json({ patient })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to load patient.' }, { status: 500 })
  }
}
