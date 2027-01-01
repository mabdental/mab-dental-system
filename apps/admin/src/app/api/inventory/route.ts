import { NextResponse } from 'next/server'
import { z } from 'zod'
import { createInventoryItem, listInventory, moveInventory } from '@mab/server'
import { ROLES_INVENTORY, canAccessBranch, requireRole } from '@/lib/rbac'

const createItemSchema = z.object({
  name: z.string().trim().min(1).max(120),
  unit: z.string().trim().min(1).max(40),
  reorderLevel: z.coerce.number().finite().min(0).default(0),
  sku: z.string().trim().max(60).optional(),
})

const movementSchema = z.object({
  itemId: z.string().trim().min(1),
  branchId: z.string().trim().min(1),
  type: z.enum(['IN', 'OUT', 'ADJUSTMENT']),
  quantity: z.coerce.number().finite(),
  reason: z.string().trim().min(1).max(200).default('Admin adjustment'),
})

export async function GET(request: Request) {
  const auth = requireRole(request, ROLES_INVENTORY)
  if (auth.response) return auth.response
  try {
    return NextResponse.json({ inventory: await listInventory() })
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : 'Unable to load inventory.' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  const auth = requireRole(request, ROLES_INVENTORY)
  if (auth.response) return auth.response
  try {
    const raw = (await request.json()) as Record<string, unknown>
    if (raw && typeof raw === 'object' && 'itemId' in raw && raw.itemId) {
      const body = movementSchema.parse(raw)
      if (!canAccessBranch(auth.session, body.branchId)) {
        return NextResponse.json({ error: 'You cannot update stock for another branch.' }, { status: 403 })
      }
      if (body.type === 'ADJUSTMENT' ? body.quantity < 0 : body.quantity <= 0) {
        return NextResponse.json(
          { error: body.type === 'ADJUSTMENT' ? 'Adjustment quantity cannot be negative.' : 'Quantity must be greater than zero.' },
          { status: 400 },
        )
      }
      const movement = await moveInventory(body, auth.session)
      return NextResponse.json({ movement }, { status: 201 })
    }
    const item = createItemSchema.parse(raw)
    return NextResponse.json({ item: await createInventoryItem(item, auth.session) }, { status: 201 })
  } catch (error) {
    const message = error instanceof z.ZodError ? 'Check the inventory item or movement details.' : error instanceof Error ? error.message : 'Unable to update inventory.'
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
