import { NextResponse } from 'next/server'
import { listStaff } from '@mab/server'
import { requireRole } from '@/lib/rbac'

export async function GET(request: Request) {
  const auth = requireRole(request, ['SUPER_ADMIN'])
  if (auth.response) return auth.response
  try {
    return NextResponse.json({ staff: await listStaff() })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to load staff.' }, { status: 500 })
  }
}
