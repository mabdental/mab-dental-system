import { NextResponse } from 'next/server'
import { z } from 'zod'
import { PAYMENT_METHODS, PAYMENT_STATUSES } from '@mab/shared'
import { createPayment, listPayments } from '@mab/server'
import { ROLES_BILLING, canAccessBranch, requireRole, scopedBranchId } from '@/lib/rbac'

const createSchema = z.object({
  appointmentId: z.string().trim().min(1).optional(),
  patientId: z.string().trim().min(1),
  branchId: z.string().trim().min(1),
  amount: z.coerce.number().finite().positive(),
  paymentMethod: z.enum(PAYMENT_METHODS as [string, ...string[]]).default('Cash'),
  status: z.enum(PAYMENT_STATUSES as [string, ...string[]]).default('PAID'),
  referenceNumber: z.string().trim().max(80).optional(),
})

export async function GET(request: Request) {
  const auth = requireRole(request, ROLES_BILLING)
  if (auth.response) return auth.response
  try {
    const branchId = scopedBranchId(auth.session, new URL(request.url).searchParams.get('branchId'))
    return NextResponse.json({ payments: await listPayments(branchId) })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to load payments.' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const auth = requireRole(request, ROLES_BILLING)
  if (auth.response) return auth.response
  try {
    const body = createSchema.parse(await request.json())
    if (!canAccessBranch(auth.session, body.branchId)) {
      return NextResponse.json({ error: 'You cannot record payments for another branch.' }, { status: 403 })
    }
    const payment = await createPayment(
      {
        appointmentId: body.appointmentId,
        patientId: body.patientId,
        branchId: body.branchId,
        amount: body.amount,
        paymentMethod: body.paymentMethod as (typeof PAYMENT_METHODS)[number],
        status: body.status as (typeof PAYMENT_STATUSES)[number],
        referenceNumber: body.referenceNumber,
      },
      auth.session,
    )
    return NextResponse.json({ payment }, { status: 201 })
  } catch (error) {
    const message = error instanceof z.ZodError ? 'Patient, branch, valid method/status, and a positive amount are required.' : error instanceof Error ? error.message : 'Unable to record payment.'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
