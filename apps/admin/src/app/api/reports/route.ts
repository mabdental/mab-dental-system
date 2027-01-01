import { NextResponse } from 'next/server'
import { reportsSnapshot } from '@mab/server'
import { ROLES_MANAGEMENT, requireRole, scopedBranchId } from '@/lib/rbac'

export async function GET(request: Request) {
  const auth = requireRole(request, ROLES_MANAGEMENT)
  if (auth.response) return auth.response
  try {
    const branchId = scopedBranchId(auth.session, new URL(request.url).searchParams.get('branchId'))
    return NextResponse.json(await reportsSnapshot(branchId))
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to load reports.' }, { status: 500 })
  }
}
