import { NextResponse } from 'next/server'
import { z } from 'zod'
import { updateService } from '@mab/server'
import { ROLES_MANAGEMENT, requireRole } from '@/lib/rbac'

const patchSchema = z.object({
  name: z.string().trim().min(2).max(120).optional(),
  category: z.string().trim().min(2).max(80).optional(),
  shortDescription: z.string().trim().min(2).max(300).optional(),
  longDescription: z.string().trim().min(2).max(2000).optional(),
  defaultDurationMinutes: z.coerce.number().int().min(15).max(480).optional(),
  price: z.union([z.literal(''), z.null(), z.coerce.number().finite().min(0)]).optional(),
  isActive: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
})

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireRole(request, ROLES_MANAGEMENT)
  if (auth.response) return auth.response
  try {
    const body = patchSchema.parse(await request.json())
    const patch = {
      ...(body.name !== undefined ? { name: body.name } : {}),
      ...(body.category !== undefined ? { category: body.category } : {}),
      ...(body.shortDescription !== undefined ? { shortDescription: body.shortDescription } : {}),
      ...(body.longDescription !== undefined ? { longDescription: body.longDescription } : {}),
      ...(body.defaultDurationMinutes !== undefined ? { defaultDurationMinutes: body.defaultDurationMinutes } : {}),
      ...(body.price !== undefined ? { price: body.price === '' || body.price === null ? null : body.price } : {}),
      ...(body.isActive !== undefined ? { isActive: body.isActive } : {}),
      ...(body.isFeatured !== undefined ? { isFeatured: body.isFeatured } : {}),
    }
    return NextResponse.json({ service: await updateService((await params).id, patch, auth.session) })
  } catch (error) {
    const message = error instanceof z.ZodError ? 'Check service fields: duration must be 15–480 minutes and price cannot be negative.' : error instanceof Error ? error.message : 'Unable to update service.'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
