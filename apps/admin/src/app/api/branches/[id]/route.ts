import { NextResponse } from 'next/server'
import { z } from 'zod'
import { updateBranch } from '@mab/server'
import { ROLES_MANAGEMENT, canAccessBranch, isValidHttpUrl, requireRole } from '@/lib/rbac'

const optionalHttpUrl = z
  .string()
  .trim()
  .max(500)
  .refine((value) => !value || isValidHttpUrl(value), 'Enter a valid http:// or https:// URL.')
  .optional()

const patchSchema = z.object({
  mapsUrl: optionalHttpUrl,
  googleReviewUrl: optionalHttpUrl,
})

export async function PATCH(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = requireRole(request, ROLES_MANAGEMENT)
  if (auth.response) return auth.response
  try {
    const id = (await params).id
    if (!canAccessBranch(auth.session, id)) {
      return NextResponse.json({ error: 'You cannot edit another branch.' }, { status: 403 })
    }
    const raw = (await request.json()) as Record<string, unknown>
    const body = patchSchema.parse(raw)
    const patch: { mapsUrl?: string; googleReviewUrl?: string } = {}
    if ('mapsUrl' in raw) patch.mapsUrl = body.mapsUrl || undefined
    if ('googleReviewUrl' in raw) patch.googleReviewUrl = body.googleReviewUrl || undefined
    return NextResponse.json({ branch: await updateBranch(id, patch, auth.session) })
  } catch (error) {
    const message = error instanceof z.ZodError ? 'Use valid http:// or https:// links only.' : error instanceof Error ? error.message : 'Unable to update branch.'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
