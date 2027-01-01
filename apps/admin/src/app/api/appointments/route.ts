import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createStaffAppointment, listAppointments, listPublicBranches } from '@mab/server'
import { ROLES_OPERATIONS, canAccessBranch, requireRole, scopedBranchId } from '@/lib/rbac'

const createSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  phone: z.string().trim().regex(/^[0-9+() .-]{10,20}$/),
  email: z.string().trim().email().max(160).optional().or(z.literal('')),
  branchSlug: z.string().trim().min(1).max(80),
  serviceSlug: z.string().trim().min(1).max(100).optional(),
  requestedStartAt: z.string().datetime(),
  initialStatus: z.enum(['PENDING_REVIEW', 'CONFIRMED']).optional(),
  patientMessage: z.string().trim().max(1000).optional(),
  internalNote: z.string().trim().max(1000).optional(),
})

export async function GET(request: Request) {
  const auth = requireRole(request, ROLES_OPERATIONS)
  if (auth.response) return auth.response
  try {
    const url = new URL(request.url)
    const branchId = scopedBranchId(auth.session, url.searchParams.get('branchId'))
    const appointments = await listAppointments({
      status: url.searchParams.get('status') || undefined,
      branchId,
      query: url.searchParams.get('query') || undefined,
    })
    return NextResponse.json({ appointments })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to load appointments.' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const auth = requireRole(request, ROLES_OPERATIONS)
  if (auth.response) return auth.response
  try {
    const body = createSchema.parse(await request.json())
    const branches = await listPublicBranches()
    const branch = branches.find((item) => item.slug === body.branchSlug)
    if (!branch) return NextResponse.json({ error: 'Selected branch was not found.' }, { status: 400 })
    if (!canAccessBranch(auth.session, branch.id)) {
      return NextResponse.json({ error: 'You cannot log appointments for another branch.' }, { status: 403 })
    }
    const result = await createStaffAppointment(
      {
        fullName: body.fullName,
        phone: body.phone,
        email: body.email || undefined,
        branchSlug: body.branchSlug,
        serviceSlug: body.serviceSlug || 'consultation',
        requestedStartAt: body.requestedStartAt,
        initialStatus: body.initialStatus ?? 'CONFIRMED',
        patientMessage: body.patientMessage,
        internalNote: body.internalNote,
      },
      auth.session,
    )
    return NextResponse.json(result, { status: 201 })
  } catch (error) {
    const message = error instanceof z.ZodError ? 'Check the appointment details and try again.' : error instanceof Error ? error.message : 'Unable to log appointment.'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
