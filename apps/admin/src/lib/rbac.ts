import { NextResponse } from 'next/server'
import type { Role } from '@mab/shared'
import type { Session } from '@mab/server'
import { sessionFromRequest } from './auth'

export const ROLES_OPERATIONS: Role[] = ['SUPER_ADMIN', 'BRANCH_MANAGER', 'RECEPTIONIST', 'DENTIST']
export const ROLES_PATIENTS: Role[] = ['SUPER_ADMIN', 'BRANCH_MANAGER', 'RECEPTIONIST', 'DENTIST', 'CASHIER']
export const ROLES_BILLING: Role[] = ['SUPER_ADMIN', 'BRANCH_MANAGER', 'CASHIER']
export const ROLES_INVENTORY: Role[] = ['SUPER_ADMIN', 'BRANCH_MANAGER', 'INVENTORY_STAFF']
export const ROLES_MANAGEMENT: Role[] = ['SUPER_ADMIN', 'BRANCH_MANAGER']
export const ROLES_ALL_STAFF: Role[] = [
  'SUPER_ADMIN',
  'BRANCH_MANAGER',
  'RECEPTIONIST',
  'DENTIST',
  'CASHIER',
  'INVENTORY_STAFF',
]

export function requireRole(
  request: Request,
  allowedRoles: Role[],
): { session: Session; response?: never } | { session?: never; response: NextResponse } {
  const session = sessionFromRequest(request)
  if (!session) {
    return { response: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) }
  }
  if (!allowedRoles.includes(session.role)) {
    return { response: NextResponse.json({ error: 'You do not have permission for this action.' }, { status: 403 }) }
  }
  return { session }
}

export function scopedBranchId(session: Session, requestedBranchId?: string | null): string | undefined {
  if (session.role !== 'SUPER_ADMIN' && session.branchId) {
    return session.branchId
  }
  return requestedBranchId && requestedBranchId !== 'ALL' ? requestedBranchId : undefined
}

export function canAccessBranch(session: Session, targetBranchId?: string | null): boolean {
  if (session.role === 'SUPER_ADMIN' || !session.branchId) return true
  if (!targetBranchId) return false
  return session.branchId === targetBranchId
}

export function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}
