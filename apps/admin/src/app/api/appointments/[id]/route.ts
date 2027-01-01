import { NextResponse } from 'next/server'
import { z } from 'zod'
import { getAppointment, updateAppointment } from '@mab/server'
import { ROLES_OPERATIONS, canAccessBranch, requireRole } from '@/lib/rbac'

const patchSchema = z.object({
  action: z.enum(['confirm', 'suggest', 'decline', 'cancel', 'check-in', 'start-treatment', 'complete', 'no-show', 'reschedule']),
  startAt: z.string().datetime().optional(),
  note: z.string().trim().max(500).optional(),
})

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireRole(request, ROLES_OPERATIONS)
  if (auth.response) return auth.response
  try {
    const appointment = await getAppointment((await params).id)
    if (!appointment) return NextResponse.json({ error: 'Appointment not found.' }, { status: 404 })
    if (!canAccessBranch(auth.session, appointment.branchId)) {
      return NextResponse.json({ error: 'You do not have access to this branch appointment.' }, { status: 403 })
    }
    return NextResponse.json({ appointment })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to load appointment.' }, { status: 500 })
  }
}

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireRole(request, ROLES_OPERATIONS)
  if (auth.response) return auth.response
  try {
    const id = (await params).id
    const existing = await getAppointment(id)
    if (!existing) return NextResponse.json({ error: 'Appointment not found.' }, { status: 404 })
    if (!canAccessBranch(auth.session, existing.branchId)) {
      return NextResponse.json({ error: 'You cannot update appointments at another branch.' }, { status: 403 })
    }
    const body = patchSchema.parse(await request.json())
    const appointment = await updateAppointment(id, body.action, { startAt: body.startAt, note: body.note }, auth.session)
    return NextResponse.json({ appointment })
  } catch (error) {
    const message = error instanceof z.ZodError ? 'Invalid appointment action payload.' : error instanceof Error ? error.message : 'Unable to update appointment.'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
