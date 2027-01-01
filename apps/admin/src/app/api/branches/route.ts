import { NextResponse } from 'next/server'
import { listBranches } from '@mab/server'
import { ROLES_ALL_STAFF, requireRole } from '@/lib/rbac'

export async function GET(request: Request) {
  const auth = requireRole(request, ROLES_ALL_STAFF)
  if (auth.response) return auth.response
  try {
    return NextResponse.json({ branches: await listBranches() })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to load branches.' }, { status: 500 })
  }
}
