import { NextResponse } from 'next/server'
import { listPatients } from '@mab/server'
import { ROLES_PATIENTS, requireRole, scopedBranchId } from '@/lib/rbac'

export async function GET(request: Request) {
  const auth = requireRole(request, ROLES_PATIENTS)
  if (auth.response) return auth.response
  try {
    const url = new URL(request.url)
    const branchId = scopedBranchId(auth.session, url.searchParams.get('branchId'))
    const patients = await listPatients(url.searchParams.get('query') || undefined, branchId)
    return NextResponse.json({ patients })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to load patients.' }, { status: 500 })
  }
}
