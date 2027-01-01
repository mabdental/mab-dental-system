import { createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto'
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import {
  Appointment,
  AppointmentStatus,
  BRANCHES,
  BUSINESS,
  Branch,
  InventoryItem,
  InventoryMovement,
  InventoryStock,
  Patient,
  Payment,
  PaymentMethod,
  PaymentStatus,
  Role,
  SERVICES,
  Service,
  StaffProfile,
  AuditLog,
  getServiceImage,
  getServiceImageForCategory,
  normalizePhone,
} from '@mab/shared'
import { sendAppointmentRequestEmail, sendAppointmentStatusEmail } from './email'

export { sendBrevoTestEmail, brevoStatus } from './email'

export type DataMode = 'supabase' | 'local'

export type LocalDb = {
  branches: Branch[]
  services: Service[]
  appointments: Appointment[]
  patients: Patient[]
  payments: Payment[]
  inventoryItems: InventoryItem[]
  inventoryStock: InventoryStock[]
  inventoryMovements: InventoryMovement[]
  staff: StaffProfile[]
  auditLogs: AuditLog[]
}

export type AppointmentInput = {
  fullName: string
  phone: string
  email?: string
  branchSlug: string
  serviceSlug?: string
  concernText?: string
  requestedStartAt: string
  patientMessage?: string
}

export type SessionActor = {
  userId?: string
  email?: string
  role?: Role
  branchId?: string
}

export type Session = {
  userId?: string
  email: string
  role: Role
  branchId?: string
  issuedAt: number
}

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isUuid(value: string) {
  return UUID_REGEX.test(value)
}

function dataFile() {
  const configured = process.env.MAB_DATA_FILE
  if (configured) {
    const isAbsolute = /^[A-Za-z]:[\\/]/.test(configured) || configured.startsWith('/')
    return isAbsolute ? configured : join(/*turbopackIgnore: true*/ process.cwd(), configured)
  }
  let current = process.cwd()
  for (let depth = 0; depth < 5; depth += 1) {
    if (existsSync(join(current, 'package.json')) && existsSync(join(current, 'packages'))) return join(current, 'data', 'local-db.json')
    current = dirname(current)
  }
  return join(process.cwd(), 'data', 'local-db.json')
}

function emptyDb(): LocalDb {
  return {
    branches: BRANCHES.map((branch) => ({ ...branch })),
    services: SERVICES.map((service) => ({ ...service })),
    appointments: [],
    patients: [],
    payments: [],
    inventoryItems: [],
    inventoryStock: [],
    inventoryMovements: [],
    staff: [],
    auditLogs: [],
  }
}

export function resetLocalDb() {
  writeDb(emptyDb())
}

function ensureDataFile() {
  const file = dataFile()
  if (!existsSync(/*turbopackIgnore: true*/ file)) {
    mkdirSync(dirname(file), { recursive: true })
    writeFileSync(file, JSON.stringify(emptyDb(), null, 2), 'utf8')
  }
  return file
}

export function readDb() {
  return JSON.parse(readFileSync(/*turbopackIgnore: true*/ ensureDataFile(), 'utf8')) as LocalDb
}

export function writeDb(db: LocalDb) {
  const file = ensureDataFile()
  const temporary = file + '.' + String(process.pid) + '.tmp'
  writeFileSync(temporary, JSON.stringify(db, null, 2), 'utf8')
  renameSync(temporary, file)
}

export function updateDb<T>(mutator: (db: LocalDb) => T) {
  const db = readDb()
  const result = mutator(db)
  writeDb(db)
  return result
}

export function isSupabaseConfigured() {
  return Boolean(supabaseUrl() && supabaseSecretKey())
}

export function getDataMode(): DataMode {
  return isSupabaseConfigured() ? 'supabase' : 'local'
}

export function getSupabaseServiceClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null
  return createClient(supabaseUrl()!, supabaseSecretKey()!, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

function supabaseUrl() {
  return process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL
}

function supabaseSecretKey() {
  return process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY
}

function supabasePublishableKey() {
  return process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY || process.env.SUPABASE_PUBLISHABLE_KEY
}

function now() {
  return new Date().toISOString()
}

function publicCode() {
  return 'MAB-' + randomBytes(4).toString('hex').toUpperCase()
}

function actorId(actor?: SessionActor) {
  return actor?.userId && isUuid(actor.userId) ? actor.userId : null
}

function branchOrThrow(slug: string, db: LocalDb) {
  const branch = db.branches.find((item) => item.slug === slug)
  if (!branch) throw new Error('Branch not found.')
  return branch
}

function serviceForSlug(slug: string | undefined, db: LocalDb) {
  if (!slug || slug === 'consultation') return undefined
  const match = db.services.find((item) => item.slug === slug)
  if (!match || !match.isActive) throw new Error('Selected service is currently unavailable.')
  return match
}

function localTimeParts(iso: string) {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: BUSINESS.timezone,
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
  return Object.fromEntries(formatter.formatToParts(new Date(iso)).map((part) => [part.type, part.value]))
}

export function validateAppointmentTime(startAt: string, durationMinutes: number) {
  const date = new Date(startAt)
  if (Number.isNaN(date.getTime())) throw new Error('Choose a valid date and time.')
  if (date.getTime() < Date.now()) throw new Error('Choose a future date and time.')
  const parts = localTimeParts(startAt)
  if (parts.weekday === 'Sun') throw new Error('Sunday appointments are strictly by appointment. Please message our Facebook page.')
  const minutes = Number(parts.hour) * 60 + Number(parts.minute)
  if (minutes < 8 * 60 || minutes + durationMinutes > 20 * 60) {
    throw new Error('Choose a time between 8:00 AM and 8:00 PM.')
  }
}

function hasConfirmedConflict(db: LocalDb, appointmentId: string | undefined, branchId: string, startAt: string, durationMinutes: number) {
  const start = new Date(startAt).getTime()
  const end = start + durationMinutes * 60_000
  return db.appointments.some((appointment) => {
    if (appointment.id === appointmentId || appointment.branchId !== branchId) return false
    if (!['CONFIRMED', 'CHECKED_IN', 'IN_TREATMENT'].includes(appointment.status)) return false
    const existingStart = new Date(appointment.confirmedStartAt ?? appointment.requestedStartAt).getTime()
    const existingEnd = existingStart + appointment.durationMinutes * 60_000
    return start < existingEnd && end > existingStart
  })
}

function addAudit(db: LocalDb, action: string, entityType: string, entityId: string | undefined, metadata?: Record<string, unknown>, actor?: SessionActor) {
  db.auditLogs.unshift({
    id: randomUUID(),
    actorUserId: actor?.userId || actor?.email,
    action,
    entityType,
    entityId,
    metadata,
    createdAt: now(),
  })
}

function assertValidMovementQuantity(type: 'IN' | 'OUT' | 'ADJUSTMENT', quantity: number) {
  if (!Number.isFinite(quantity)) throw new Error('Enter a valid stock quantity.')
  if (type === 'ADJUSTMENT' ? quantity < 0 : quantity <= 0) {
    throw new Error(type === 'ADJUSTMENT' ? 'Adjustment quantity cannot be negative.' : 'Quantity must be greater than zero.')
  }
}

export function createLocalAppointment(
  input: AppointmentInput,
  options?: { source?: 'PUBLIC' | 'STAFF'; initialStatus?: 'PENDING_REVIEW' | 'CONFIRMED'; internalNote?: string; actor?: SessionActor },
) {
  return updateDb((db) => {
    const branch = branchOrThrow(input.branchSlug, db)
    const service = serviceForSlug(input.serviceSlug, db)
    const duration = service?.defaultDurationMinutes ?? 30
    const status: AppointmentStatus = options?.initialStatus ?? 'PENDING_REVIEW'
    validateAppointmentTime(input.requestedStartAt, duration)
    if (status === 'CONFIRMED' && hasConfirmedConflict(db, undefined, branch.id, input.requestedStartAt, duration)) {
      throw new Error('That time overlaps another confirmed appointment at this branch.')
    }
    const phoneNormalized = normalizePhone(input.phone)
    let patient = db.patients.find((item) => item.phoneNormalized === phoneNormalized)
    if (!patient) {
      patient = {
        id: randomUUID(),
        fullName: input.fullName.trim(),
        phone: input.phone.trim(),
        phoneNormalized,
        email: input.email?.trim() || undefined,
        preferredBranchId: branch.id,
        createdAt: now(),
        updatedAt: now(),
      }
      db.patients.push(patient)
    } else {
      patient.fullName = input.fullName.trim()
      patient.phone = input.phone.trim()
      patient.email = input.email?.trim() || patient.email
      patient.preferredBranchId = branch.id
      patient.updatedAt = now()
    }
    const timestamp = now()
    const appointment: Appointment = {
      id: randomUUID(),
      publicCode: publicCode(),
      patientId: patient.id,
      branchId: branch.id,
      serviceId: service?.id,
      concernText: input.concernText?.trim() || undefined,
      requestedStartAt: input.requestedStartAt,
      confirmedStartAt: status === 'CONFIRMED' ? input.requestedStartAt : undefined,
      durationMinutes: duration,
      status,
      source: options?.source ?? 'PUBLIC',
      patientMessage: input.patientMessage?.trim() || undefined,
      internalNote: options?.internalNote?.trim() || undefined,
      createdByStaffId: options?.actor?.userId || options?.actor?.email,
      createdAt: timestamp,
      updatedAt: timestamp,
      statusHistory: [
        {
          id: randomUUID(),
          toStatus: status,
          changedBy: options?.actor?.userId || options?.actor?.email,
          note: options?.source === 'STAFF'
            ? status === 'CONFIRMED'
              ? 'Logged and confirmed by clinic staff.'
              : 'Logged by clinic staff.'
            : 'Public appointment request received.',
          createdAt: timestamp,
        },
      ],
    }
    db.appointments.unshift(appointment)
    addAudit(
      db,
      options?.source === 'STAFF' ? 'APPOINTMENT_LOGGED_BY_STAFF' : 'APPOINTMENT_REQUESTED',
      'appointment',
      appointment.id,
      { branch: branch.slug, status },
      options?.actor,
    )
    return { appointment: enrichAppointment(appointment, db), patient }
  })
}

async function createSupabaseAppointment(
  input: AppointmentInput,
  options?: { source?: 'PUBLIC' | 'STAFF'; initialStatus?: 'PENDING_REVIEW' | 'CONFIRMED'; internalNote?: string; actor?: SessionActor },
) {
  const supabase = getSupabaseServiceClient()
  if (!supabase) return createLocalAppointment(input, options)

  const branchQuery = await supabase.from('branches').select('*').eq('slug', input.branchSlug).eq('is_active', true).maybeSingle()
  if (branchQuery.error) throw new Error('Unable to access branch directory.')
  if (!branchQuery.data) throw new Error('Branch not found.')
  const branch = mapBranch(branchQuery.data)

  let service: Service | undefined
  if (input.serviceSlug && input.serviceSlug !== 'consultation') {
    const serviceQuery = await supabase.from('services').select('*').eq('slug', input.serviceSlug).maybeSingle()
    if (serviceQuery.error) throw new Error('Unable to access services catalog.')
    if (!serviceQuery.data || !booleanValue(asRow(serviceQuery.data).is_active, false)) {
      throw new Error('Selected service is currently unavailable.')
    }
    service = mapService(serviceQuery.data)
  }

  const duration = service?.defaultDurationMinutes ?? 30
  const status: AppointmentStatus = options?.initialStatus ?? 'PENDING_REVIEW'
  validateAppointmentTime(input.requestedStartAt, duration)

  if (status === 'CONFIRMED') {
    const conflicts = await supabase
      .from('appointments')
      .select('id, branch_id, confirmed_start_at, requested_start_at, duration_minutes, status')
      .eq('branch_id', branch.id)
      .in('status', ['CONFIRMED', 'CHECKED_IN', 'IN_TREATMENT'])
    if (conflicts.error) throw new Error('Unable to verify appointment availability.')
    const targetStart = new Date(input.requestedStartAt).getTime()
    const hasConflict = asRows(conflicts.data).some((row) => {
      const existingStart = new Date(optionalString(row.confirmed_start_at) ?? stringValue(row.requested_start_at)).getTime()
      const existingEnd = existingStart + numberValue(row.duration_minutes, 30) * 60_000
      return targetStart < existingEnd && targetStart + duration * 60_000 > existingStart
    })
    if (hasConflict) throw new Error('That time overlaps another confirmed appointment at this branch.')
  }

  const phoneNormalized = normalizePhone(input.phone)
  const timestamp = now()
  const patientQuery = await supabase.from('patients').select('*').eq('phone_normalized', phoneNormalized).maybeSingle()
  if (patientQuery.error) throw new Error('Unable to access the appointment database.')
  let patient: Patient
  if (!patientQuery.data) {
    const inserted = await supabase
      .from('patients')
      .insert({
        full_name: input.fullName.trim(),
        phone: input.phone.trim(),
        phone_normalized: phoneNormalized,
        email: input.email?.trim() || null,
        preferred_branch_id: branch.id,
        updated_at: timestamp,
      })
      .select('*')
      .single()
    if (inserted.error) throw new Error('Unable to save the patient details.')
    patient = mapPatient(inserted.data)
  } else {
    const existing = mapPatient(patientQuery.data)
    const updatedPatient = await supabase
      .from('patients')
      .update({
        full_name: input.fullName.trim(),
        phone: input.phone.trim(),
        email: input.email?.trim() || existing.email || null,
        preferred_branch_id: branch.id,
        updated_at: timestamp,
      })
      .eq('id', existing.id)
      .select('*')
      .single()
    if (updatedPatient.error) throw new Error('Unable to update the returning patient details.')
    patient = mapPatient(updatedPatient.data)
  }

  const code = publicCode()
  const insertedAppt = await supabase
    .from('appointments')
    .insert({
      public_code: code,
      patient_id: patient.id,
      branch_id: branch.id,
      service_id: service?.id ?? null,
      requested_start_at: input.requestedStartAt,
      confirmed_start_at: status === 'CONFIRMED' ? input.requestedStartAt : null,
      duration_minutes: duration,
      status,
      source: options?.source ?? 'PUBLIC',
      patient_message: input.patientMessage?.trim() || null,
      concern_text: input.concernText?.trim() || null,
      internal_note: options?.internalNote?.trim() || null,
      created_by_staff_id: actorId(options?.actor),
      updated_at: timestamp,
    })
    .select('*')
    .single()
  if (insertedAppt.error) throw new Error('Unable to submit the appointment request.')

  const appointmentId = stringValue(asRow(insertedAppt.data).id)
  const historyNote = options?.source === 'STAFF'
    ? status === 'CONFIRMED'
      ? 'Logged and confirmed by clinic staff.'
      : 'Logged by clinic staff.'
    : 'Public appointment request received.'
  await supabase.from('appointment_status_history').insert({
    appointment_id: appointmentId,
    from_status: null,
    to_status: status,
    changed_by: actorId(options?.actor),
    note: historyNote,
  })
  await supabase.from('audit_logs').insert({
    actor_user_id: actorId(options?.actor),
    action: options?.source === 'STAFF' ? 'APPOINTMENT_LOGGED_BY_STAFF' : 'APPOINTMENT_REQUESTED',
    entity_type: 'appointment',
    entity_id: appointmentId,
    metadata: { branch: branch.slug, status, source: options?.source ?? 'PUBLIC' },
  })

  if ((options?.source ?? 'PUBLIC') === 'PUBLIC') {
    await sendAppointmentRequestEmail({
      recipient: input.email,
      patientName: input.fullName,
      publicCode: code,
      branchName: branch.name,
      branchSlug: branch.slug,
      serviceName: service?.name || BUSINESS.consultation,
      serviceSlug: service?.slug,
      requestedStartAt: input.requestedStartAt,
    })
  }

  const enriched = await getAppointment(appointmentId)
  return { appointment: enriched ?? mapAppointment(insertedAppt.data), patient }
}

export async function createPublicAppointment(input: AppointmentInput) {
  return createSupabaseAppointment(input, { source: 'PUBLIC', initialStatus: 'PENDING_REVIEW' })
}

export async function createStaffAppointment(
  input: AppointmentInput & { initialStatus?: 'PENDING_REVIEW' | 'CONFIRMED'; internalNote?: string },
  actor?: SessionActor,
) {
  return createSupabaseAppointment(input, {
    source: 'STAFF',
    initialStatus: input.initialStatus ?? 'CONFIRMED',
    internalNote: input.internalNote,
    actor,
  })
}

export function enrichAppointment(appointment: Appointment, db: LocalDb) {
  return {
    ...appointment,
    patient: db.patients.find((item) => item.id === appointment.patientId),
    branch: db.branches.find((item) => item.id === appointment.branchId),
    service: db.services.find((item) => item.id === appointment.serviceId),
    payments: db.payments.filter((item) => item.appointmentId === appointment.id),
  }
}

export function listLocalAppointments(filters?: { status?: string; branchId?: string; query?: string }) {
  const db = readDb()
  const query = filters?.query?.toLowerCase().trim()
  return db.appointments
    .filter((appointment) => !filters?.status || filters.status === 'ALL' || appointment.status === filters.status)
    .filter((appointment) => !filters?.branchId || filters.branchId === 'ALL' || appointment.branchId === filters.branchId)
    .map((appointment) => enrichAppointment(appointment, db))
    .filter((appointment) => !query || appointment.publicCode.toLowerCase().includes(query) || appointment.patient?.fullName.toLowerCase().includes(query) || appointment.patient?.phone.includes(query))
}

export function getLocalAppointment(id: string) {
  const db = readDb()
  const appointment = db.appointments.find((item) => item.id === id)
  return appointment ? enrichAppointment(appointment, db) : null
}

const ACTION_TARGET_STATUS: Record<string, AppointmentStatus> = {
  confirm: 'CONFIRMED',
  suggest: 'RESCHEDULE_PROPOSED',
  decline: 'DECLINED',
  cancel: 'CANCELLED',
  'check-in': 'CHECKED_IN',
  'start-treatment': 'IN_TREATMENT',
  complete: 'COMPLETED',
  'no-show': 'NO_SHOW',
  reschedule: 'CONFIRMED',
}

const ALLOWED_TRANSITIONS: Record<AppointmentStatus, AppointmentStatus[]> = {
  PENDING_REVIEW: ['CONFIRMED', 'RESCHEDULE_PROPOSED', 'DECLINED', 'CANCELLED'],
  CONFIRMED: ['CHECKED_IN', 'RESCHEDULE_PROPOSED', 'CANCELLED', 'NO_SHOW'],
  RESCHEDULE_PROPOSED: ['CONFIRMED', 'DECLINED', 'CANCELLED'],
  CHECKED_IN: ['IN_TREATMENT', 'CANCELLED'],
  IN_TREATMENT: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
  DECLINED: [],
  NO_SHOW: [],
}

export function updateLocalAppointment(
  id: string,
  action: string,
  payload: { startAt?: string; note?: string },
  actor?: SessionActor,
) {
  return updateDb((db) => {
    const appointment = db.appointments.find((item) => item.id === id)
    if (!appointment) throw new Error('Appointment not found.')
    const from = appointment.status
    const to = ACTION_TARGET_STATUS[action]
    if (!to) throw new Error('Unknown appointment action.')
    const isConfirmedReschedule = action === 'reschedule' && from === 'CONFIRMED' && to === 'CONFIRMED'
    if (!ALLOWED_TRANSITIONS[from].includes(to) && !isConfirmedReschedule) throw new Error('Cannot move ' + from + ' to ' + to + '.')
    const startAt = payload.startAt || appointment.confirmedStartAt || appointment.requestedStartAt
    if (to === 'CONFIRMED' || to === 'RESCHEDULE_PROPOSED') {
      validateAppointmentTime(startAt, appointment.durationMinutes)
      if (to === 'CONFIRMED' && hasConfirmedConflict(db, appointment.id, appointment.branchId, startAt, appointment.durationMinutes)) {
        throw new Error('That time overlaps another confirmed appointment at this branch.')
      }
      appointment.confirmedStartAt = startAt
    }
    appointment.status = to
    appointment.updatedAt = now()
    appointment.updatedByStaffId = actor?.userId || actor?.email
    if (to === 'CANCELLED') appointment.cancelledAt = now()
    if (to === 'COMPLETED') {
      appointment.completedAt = now()
      const patient = db.patients.find((item) => item.id === appointment.patientId)
      if (patient) patient.lastVisitAt = now()
    }
    appointment.statusHistory.unshift({
      id: randomUUID(),
      fromStatus: from,
      toStatus: to,
      changedBy: actor?.userId || actor?.email,
      note: payload.note,
      createdAt: now(),
    })
    addAudit(db, 'APPOINTMENT_' + action.toUpperCase(), 'appointment', id, { from, to, note: payload.note }, actor)
    return enrichAppointment(appointment, db)
  })
}

export function listLocalPatients(query?: string, branchId?: string) {
  const db = readDb()
  const normalized = query?.toLowerCase().trim()
  return db.patients
    .filter((patient) => {
      if (branchId && branchId !== 'ALL') {
        const hasBranchMatch =
          patient.preferredBranchId === branchId ||
          db.appointments.some((appointment) => appointment.patientId === patient.id && appointment.branchId === branchId)
        if (!hasBranchMatch) return false
      }
      return (
        !normalized ||
        patient.fullName.toLowerCase().includes(normalized) ||
        patient.phone.includes(normalized) ||
        patient.email?.toLowerCase().includes(normalized)
      )
    })
    .map((patient) => ({
      ...patient,
      appointments: db.appointments.filter((appointment) => appointment.patientId === patient.id),
      payments: db.payments.filter((payment) => payment.patientId === patient.id),
    }))
}

export function getLocalPatient(id: string) {
  const db = readDb()
  const patient = db.patients.find((item) => item.id === id)
  if (!patient) return null
  return {
    ...patient,
    appointments: db.appointments.filter((appointment) => appointment.patientId === id).map((appointment) => enrichAppointment(appointment, db)),
    payments: db.payments.filter((payment) => payment.patientId === id),
  }
}

export function listLocalPayments(branchId?: string) {
  const db = readDb()
  return db.payments
    .filter((payment) => !branchId || branchId === 'ALL' || payment.branchId === branchId)
    .map((payment) => ({
      ...payment,
      patient: db.patients.find((patient) => patient.id === payment.patientId),
      branch: db.branches.find((branch) => branch.id === payment.branchId),
    }))
}

export function createLocalPayment(
  input: { appointmentId?: string; patientId: string; branchId: string; amount: number; paymentMethod: PaymentMethod; status: PaymentStatus; referenceNumber?: string },
  actor?: SessionActor,
) {
  return updateDb((db) => {
    const payment: Payment = {
      id: randomUUID(),
      ...input,
      referenceNumber: input.referenceNumber?.trim() || undefined,
      paidAt: input.status === 'PAID' || input.status === 'PARTIAL' ? now() : undefined,
      createdBy: actor?.userId || actor?.email,
      createdAt: now(),
    }
    db.payments.unshift(payment)
    addAudit(db, 'PAYMENT_RECORDED', 'payment', payment.id, { amount: input.amount, method: input.paymentMethod, status: input.status }, actor)
    return payment
  })
}

export function listLocalInventory() {
  const db = readDb()
  return db.inventoryItems.map((item) => ({
    ...item,
    stock: db.inventoryStock
      .filter((stock) => stock.inventoryItemId === item.id)
      .map((stock) => ({ ...stock, branch: db.branches.find((branch) => branch.id === stock.branchId) })),
  }))
}

export function createLocalInventoryItem(
  input: { name: string; unit: string; reorderLevel: number; sku?: string },
  actor?: SessionActor,
) {
  return updateDb((db) => {
    const item: InventoryItem = {
      id: randomUUID(),
      name: input.name.trim(),
      unit: input.unit.trim(),
      reorderLevel: input.reorderLevel,
      sku: input.sku?.trim() || undefined,
      isActive: true,
      createdAt: now(),
      updatedAt: now(),
    }
    db.inventoryItems.unshift(item)
    addAudit(db, 'INVENTORY_ITEM_CREATED', 'inventory_item', item.id, { name: item.name }, actor)
    return item
  })
}

export function moveLocalInventory(
  input: { itemId: string; branchId: string; type: 'IN' | 'OUT' | 'ADJUSTMENT'; quantity: number; reason: string },
  actor?: SessionActor,
) {
  assertValidMovementQuantity(input.type, input.quantity)
  return updateDb((db) => {
    if (!db.inventoryItems.some((item) => item.id === input.itemId)) throw new Error('Inventory item not found.')
    if (!db.branches.some((branch) => branch.id === input.branchId)) throw new Error('Branch not found.')
    const existing = db.inventoryStock.find((stock) => stock.inventoryItemId === input.itemId && stock.branchId === input.branchId)
    const current = existing?.quantity ?? 0
    const next = input.type === 'IN' ? current + input.quantity : input.type === 'OUT' ? current - input.quantity : input.quantity
    if (next < 0) throw new Error('Stock cannot go below zero.')
    if (existing) {
      existing.quantity = next
      existing.updatedAt = now()
    } else {
      db.inventoryStock.push({ branchId: input.branchId, inventoryItemId: input.itemId, quantity: next, updatedAt: now() })
    }
    const movement: InventoryMovement = {
      id: randomUUID(),
      inventoryItemId: input.itemId,
      branchId: input.branchId,
      type: input.type,
      quantity: input.quantity,
      reason: input.reason.trim(),
      createdBy: actor?.userId || actor?.email,
      createdAt: now(),
    }
    db.inventoryMovements.unshift(movement)
    addAudit(db, 'INVENTORY_MOVEMENT_RECORDED', 'inventory_item', input.itemId, { branchId: input.branchId, type: input.type, quantity: input.quantity }, actor)
    return movement
  })
}

export function listLocalServices() {
  return readDb().services.map((service) => ({
    ...service,
    imageUrl: getServiceImage(service.slug, service.category),
  }))
}

export function updateLocalService(id: string, patch: Partial<Service>, actor?: SessionActor) {
  return updateDb((db) => {
    const service = db.services.find((item) => item.id === id)
    if (!service) throw new Error('Service not found.')
    Object.assign(service, patch)
    addAudit(db, 'SERVICE_UPDATED', 'service', id, { fields: Object.keys(patch) }, actor)
    return service
  })
}

export function updateLocalBranch(id: string, patch: Partial<Branch>, actor?: SessionActor) {
  return updateDb((db) => {
    const branch = db.branches.find((item) => item.id === id)
    if (!branch) throw new Error('Branch not found.')
    if ('mapsUrl' in patch) branch.mapsUrl = patch.mapsUrl
    if ('googleReviewUrl' in patch) branch.googleReviewUrl = patch.googleReviewUrl
    addAudit(db, 'BRANCH_UPDATED', 'branch', id, { fields: Object.keys(patch) }, actor)
    return branch
  })
}

export function dashboardSnapshot(branchId?: string) {
  const db = readDb()
  const scopedAppointments = db.appointments.filter((appointment) => !branchId || branchId === 'ALL' || appointment.branchId === branchId)
  const scopedPayments = db.payments.filter((payment) => !branchId || branchId === 'ALL' || payment.branchId === branchId)
  const scopedStock = db.inventoryStock.filter((stock) => !branchId || branchId === 'ALL' || stock.branchId === branchId)
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: BUSINESS.timezone }).format(new Date())
  const dayAppointments = scopedAppointments.filter((appointment) => {
    const target = appointment.confirmedStartAt ?? appointment.requestedStartAt
    return new Intl.DateTimeFormat('en-CA', { timeZone: BUSINESS.timezone }).format(new Date(target)) === today
  })
  const paymentsToday = scopedPayments.filter(
    (payment) => payment.paidAt && new Intl.DateTimeFormat('en-CA', { timeZone: BUSINESS.timezone }).format(new Date(payment.paidAt)) === today && payment.status === 'PAID',
  )
  return {
    today: dayAppointments.map((appointment) => enrichAppointment(appointment, db)),
    counts: {
      today: dayAppointments.length,
      pending: scopedAppointments.filter((item) => item.status === 'PENDING_REVIEW').length,
      confirmed: dayAppointments.filter((item) => item.status === 'CONFIRMED').length,
      checkedIn: dayAppointments.filter((item) => item.status === 'CHECKED_IN').length,
      completed: dayAppointments.filter((item) => item.status === 'COMPLETED').length,
      noShow: dayAppointments.filter((item) => item.status === 'NO_SHOW').length,
      payments: paymentsToday.reduce((sum, payment) => sum + payment.amount, 0),
      lowStock: scopedStock.filter((stock) => {
        const item = db.inventoryItems.find((candidate) => candidate.id === stock.inventoryItemId)
        return item && stock.quantity <= item.reorderLevel
      }).length,
    },
  }
}

function sessionSecret() {
  const configured = process.env.MAB_SESSION_SECRET?.trim()
  if (configured) return configured
  if (process.env.NODE_ENV === 'production') {
    throw new Error('MAB_SESSION_SECRET must be configured in production.')
  }
  return 'mab-local-development-session-secret'
}

export function createSessionToken(
  input: string | { userId?: string; email: string; role: Role; branchId?: string },
  roleArg: Role = 'SUPER_ADMIN',
) {
  const session: Session =
    typeof input === 'string'
      ? { email: input, role: roleArg, issuedAt: Date.now() }
      : { userId: input.userId, email: input.email, role: input.role, branchId: input.branchId, issuedAt: Date.now() }
  const payload = Buffer.from(JSON.stringify(session), 'utf8').toString('base64url')
  const signature = createHmac('sha256', sessionSecret()).update(payload).digest('base64url')
  return payload + '.' + signature
}

export function readSessionToken(token?: string): Session | null {
  if (!token) return null
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [payload, signature] = parts
  if (!payload || !signature) return null
  try {
    const expected = createHmac('sha256', sessionSecret()).update(payload).digest('base64url')
    const sigBuf = Buffer.from(signature, 'utf8')
    const expBuf = Buffer.from(expected, 'utf8')
    if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) return null
    const data = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Session
    if (!data.email || !data.role || Date.now() - data.issuedAt > 1000 * 60 * 60 * 12) return null
    return data
  } catch {
    return null
  }
}

export function localLoginAllowed(email: string, password: string) {
  const configuredEmail = process.env.MAB_BOOTSTRAP_ADMIN_EMAIL
  const configuredPassword = process.env.MAB_BOOTSTRAP_ADMIN_PASSWORD
  if (configuredEmail || configuredPassword) return email === configuredEmail && password === configuredPassword
  return process.env.NODE_ENV !== 'production' && Boolean(email.trim() && password.trim())
}

export async function authenticateAdmin(email: string, password: string): Promise<{ userId?: string; email: string; role: Role; branchId?: string } | null> {
  const url = supabaseUrl()
  const publishableKey = supabasePublishableKey()
  if (isSupabaseConfigured() && url && publishableKey) {
    const authClient = createClient(url, publishableKey, { auth: { autoRefreshToken: false, persistSession: false } })
    const authResult = await authClient.auth.signInWithPassword({ email, password })
    if (!authResult.error && authResult.data.user) {
      const supabase = getSupabaseServiceClient()
      if (supabase) {
        const profile = await supabase
          .from('staff_profiles')
          .select('id, email, role, branch_id, is_active')
          .eq('id', authResult.data.user.id)
          .maybeSingle()
        if (!profile.error && profile.data?.is_active) {
          return {
            userId: stringValue(profile.data.id),
            email: stringValue(profile.data.email, email),
            role: stringValue(profile.data.role, 'SUPER_ADMIN') as Role,
            branchId: optionalString(profile.data.branch_id),
          }
        }
      }
    }
  }
  return localLoginAllowed(email, password) ? { email, role: 'SUPER_ADMIN' as Role } : null
}

type SupabaseRow = Record<string, unknown>

function asRow(value: unknown): SupabaseRow {
  return value && typeof value === 'object' && !Array.isArray(value) ? (value as SupabaseRow) : {}
}

function asRows(value: unknown) {
  return Array.isArray(value) ? value.map(asRow) : []
}

function stringValue(value: unknown, fallback = '') {
  return typeof value === 'string' ? value : value === null || value === undefined ? fallback : String(value)
}

function optionalString(value: unknown) {
  const result = stringValue(value)
  return result || undefined
}

function numberValue(value: unknown, fallback = 0) {
  const result = typeof value === 'number' ? value : Number(value)
  return Number.isFinite(result) ? result : fallback
}

function booleanValue(value: unknown, fallback = false) {
  return typeof value === 'boolean' ? value : fallback
}

function arrayValue<T>(value: unknown, fallback: T[] = []) {
  return Array.isArray(value) && value.length > 0 ? (value as T[]) : fallback
}

function relatedRow(source: SupabaseRow, key: string) {
  const value = source[key]
  return Array.isArray(value) ? asRow(value[0]) : asRow(value)
}

function mapBranch(value: unknown): Branch {
  const row = asRow(value)
  const fallback = BRANCHES.find((item) => item.id === optionalString(row.id) || item.slug === optionalString(row.slug))
  return {
    ...(fallback ?? {
      id: stringValue(row.id),
      slug: stringValue(row.slug),
      name: stringValue(row.name),
      shortName: stringValue(row.name),
      address: stringValue(row.address),
      plusCode: stringValue(row.plus_code),
      smartPhone: stringValue(row.smart_phone),
      globePhone: stringValue(row.globe_phone),
      isGoogleBusinessVerified: booleanValue(row.is_google_business_verified),
      imageUrl: '/images/clinic-signage.jpg',
    }),
    id: stringValue(row.id, fallback?.id),
    slug: stringValue(row.slug, fallback?.slug),
    name: stringValue(row.name, fallback?.name),
    shortName: fallback?.shortName ?? stringValue(row.name),
    address: stringValue(row.address, fallback?.address),
    plusCode: stringValue(row.plus_code, fallback?.plusCode),
    latitude: row.latitude === null || row.latitude === undefined ? fallback?.latitude : numberValue(row.latitude),
    longitude: row.longitude === null || row.longitude === undefined ? fallback?.longitude : numberValue(row.longitude),
    smartPhone: stringValue(row.smart_phone, fallback?.smartPhone),
    globePhone: stringValue(row.globe_phone, fallback?.globePhone),
    mapsUrl: optionalString(row.maps_url) ?? fallback?.mapsUrl,
    googleBusinessProfileUrl: optionalString(row.google_business_profile_url) ?? fallback?.googleBusinessProfileUrl,
    googleReviewUrl: optionalString(row.google_review_url) ?? fallback?.googleReviewUrl,
    isGoogleBusinessVerified: booleanValue(row.is_google_business_verified, fallback?.isGoogleBusinessVerified ?? false),
    imageUrl: fallback?.imageUrl ?? '/images/clinic-signage.jpg',
  }
}

function mapService(value: unknown): Service {
  const row = asRow(value)
  const fallback = SERVICES.find((item) => item.id === optionalString(row.id) || item.slug === optionalString(row.slug))
  const slug = stringValue(row.slug, fallback?.slug)
  const category = stringValue(row.category, fallback?.category)
  const imageUrl = getServiceImage(slug, category)
  return {
    ...(fallback ?? {
      id: stringValue(row.id),
      slug,
      name: stringValue(row.name),
      category,
      shortDescription: stringValue(row.short_description),
      longDescription: stringValue(row.long_description),
      defaultDurationMinutes: numberValue(row.default_duration_minutes, 60),
      price: row.price === null || row.price === undefined ? null : numberValue(row.price),
      isActive: booleanValue(row.is_active, true),
      isFeatured: booleanValue(row.is_featured),
      imageUrl,
      concernTags: [],
      processSteps: [],
      faq: [],
    }),
    id: stringValue(row.id, fallback?.id),
    slug,
    name: stringValue(row.name, fallback?.name),
    category,
    shortDescription: stringValue(row.short_description, fallback?.shortDescription),
    longDescription: stringValue(row.long_description, fallback?.longDescription),
    defaultDurationMinutes: numberValue(row.default_duration_minutes, fallback?.defaultDurationMinutes ?? 60),
    price: row.price === null || row.price === undefined ? (fallback?.price ?? null) : numberValue(row.price),
    isActive: booleanValue(row.is_active, fallback?.isActive ?? true),
    isFeatured: booleanValue(row.is_featured, fallback?.isFeatured ?? false),
    imageUrl,
    concernTags: arrayValue<string>(row.concern_tags, fallback?.concernTags ?? []),
    processSteps: arrayValue<string>(row.process_steps, fallback?.processSteps ?? []),
    faq: arrayValue<{ question: string; answer: string }>(row.faq, fallback?.faq ?? []),
  }
}

function mapPatient(value: unknown): Patient {
  const row = asRow(value)
  return {
    id: stringValue(row.id),
    fullName: stringValue(row.full_name),
    phone: stringValue(row.phone),
    phoneNormalized: stringValue(row.phone_normalized),
    email: optionalString(row.email),
    preferredBranchId: optionalString(row.preferred_branch_id),
    createdAt: stringValue(row.created_at),
    updatedAt: stringValue(row.updated_at),
    lastVisitAt: optionalString(row.last_visit_at),
  }
}

function mapPayment(value: unknown): Payment {
  const row = asRow(value)
  return {
    id: stringValue(row.id),
    appointmentId: optionalString(row.appointment_id),
    patientId: stringValue(row.patient_id),
    branchId: stringValue(row.branch_id),
    amount: numberValue(row.amount),
    paymentMethod: stringValue(row.payment_method) as PaymentMethod,
    status: stringValue(row.status) as PaymentStatus,
    referenceNumber: optionalString(row.reference_number),
    paidAt: optionalString(row.paid_at),
    createdBy: optionalString(row.created_by),
    createdAt: stringValue(row.created_at),
  }
}

function mapAppointment(value: unknown) {
  const row = asRow(value)
  const history = asRows(row.appointment_status_history).map((item) => ({
    id: stringValue(item.id),
    fromStatus: optionalString(item.from_status) as AppointmentStatus | undefined,
    toStatus: stringValue(item.to_status) as AppointmentStatus,
    changedBy: optionalString(item.changed_by),
    note: optionalString(item.note),
    createdAt: stringValue(item.created_at),
  }))
  const appointment: Appointment = {
    id: stringValue(row.id),
    publicCode: stringValue(row.public_code),
    patientId: stringValue(row.patient_id),
    branchId: stringValue(row.branch_id),
    serviceId: optionalString(row.service_id),
    concernText: optionalString(row.concern_text),
    requestedStartAt: stringValue(row.requested_start_at),
    confirmedStartAt: optionalString(row.confirmed_start_at),
    durationMinutes: numberValue(row.duration_minutes, 30),
    status: stringValue(row.status) as AppointmentStatus,
    source: stringValue(row.source, 'PUBLIC') as Appointment['source'],
    patientMessage: optionalString(row.patient_message),
    internalNote: optionalString(row.internal_note),
    assignedDentistId: optionalString(row.assigned_dentist_id),
    createdByStaffId: optionalString(row.created_by_staff_id),
    updatedByStaffId: optionalString(row.updated_by_staff_id),
    createdAt: stringValue(row.created_at),
    updatedAt: stringValue(row.updated_at),
    cancelledAt: optionalString(row.cancelled_at),
    completedAt: optionalString(row.completed_at),
    statusHistory: history,
  }
  return {
    ...appointment,
    patient: Object.keys(relatedRow(row, 'patients')).length ? mapPatient(relatedRow(row, 'patients')) : undefined,
    branch: Object.keys(relatedRow(row, 'branches')).length ? mapBranch(relatedRow(row, 'branches')) : undefined,
    service: Object.keys(relatedRow(row, 'services')).length ? mapService(relatedRow(row, 'services')) : undefined,
    payments: asRows(row.payments).map(mapPayment),
  }
}

function databaseUnavailable() {
  return new Error('The clinic database is not configured.')
}

async function supabaseAppointmentRows(filters?: { status?: string; branchId?: string; patientId?: string }) {
  const supabase = getSupabaseServiceClient()
  if (!supabase) throw databaseUnavailable()
  let query = supabase
    .from('appointments')
    .select('*, patients(*), branches(*), services(*), appointment_status_history(*), payments(*)')
    .order('created_at', { ascending: false })
  if (filters?.status && filters.status !== 'ALL') query = query.eq('status', filters.status)
  if (filters?.branchId && filters.branchId !== 'ALL') query = query.eq('branch_id', filters.branchId)
  if (filters?.patientId) query = query.eq('patient_id', filters.patientId)
  const result = await query
  if (result.error) throw new Error('Unable to access the appointment database.')
  return asRows(result.data)
}

export async function listAppointments(filters?: { status?: string; branchId?: string; query?: string }) {
  if (!isSupabaseConfigured()) return listLocalAppointments(filters)
  const query = filters?.query?.toLowerCase().trim()
  return (await supabaseAppointmentRows(filters))
    .map(mapAppointment)
    .filter((appointment) => !query || appointment.publicCode.toLowerCase().includes(query) || appointment.patient?.fullName.toLowerCase().includes(query) || appointment.patient?.phone.includes(query))
}

export async function getAppointment(id: string) {
  if (!isSupabaseConfigured()) return getLocalAppointment(id)
  if (!isUuid(id)) return null
  const supabase = getSupabaseServiceClient()
  if (!supabase) throw databaseUnavailable()
  const result = await supabase
    .from('appointments')
    .select('*, patients(*), branches(*), services(*), appointment_status_history(*), payments(*)')
    .eq('id', id)
    .maybeSingle()
  if (result.error) throw new Error('Unable to access the appointment database.')
  return result.data ? mapAppointment(result.data) : null
}

export async function updateAppointment(
  id: string,
  action: string,
  payload: { startAt?: string; note?: string },
  actor?: SessionActor,
) {
  if (!isSupabaseConfigured()) return updateLocalAppointment(id, action, payload, actor)
  if (!isUuid(id)) throw new Error('Appointment not found.')
  const supabase = getSupabaseServiceClient()
  if (!supabase) throw databaseUnavailable()
  const currentResult = await supabase
    .from('appointments')
    .select('*, patients(*), branches(*), services(*), appointment_status_history(*), payments(*)')
    .eq('id', id)
    .maybeSingle()
  if (currentResult.error) throw new Error('Unable to access the appointment database.')
  if (!currentResult.data) throw new Error('Appointment not found.')
  const current = mapAppointment(currentResult.data)
  const from = current.status
  const to = ACTION_TARGET_STATUS[action]
  if (!to) throw new Error('Unknown appointment action.')
  const isConfirmedReschedule = action === 'reschedule' && from === 'CONFIRMED' && to === 'CONFIRMED'
  if (!ALLOWED_TRANSITIONS[from].includes(to) && !isConfirmedReschedule) throw new Error('Cannot move ' + from + ' to ' + to + '.')
  const startAt = payload.startAt || current.confirmedStartAt || current.requestedStartAt
  if (to === 'CONFIRMED' || to === 'RESCHEDULE_PROPOSED') {
    validateAppointmentTime(startAt, current.durationMinutes)
    if (to === 'CONFIRMED') {
      const conflicts = await supabase
        .from('appointments')
        .select('id, branch_id, confirmed_start_at, requested_start_at, duration_minutes, status')
        .eq('branch_id', current.branchId)
        .in('status', ['CONFIRMED', 'CHECKED_IN', 'IN_TREATMENT'])
      if (conflicts.error) throw new Error('Unable to verify appointment availability.')
      const hasConflict = asRows(conflicts.data).some((row) => {
        if (stringValue(row.id) === id) return false
        const existingStart = new Date(optionalString(row.confirmed_start_at) ?? stringValue(row.requested_start_at)).getTime()
        const existingEnd = existingStart + numberValue(row.duration_minutes, 30) * 60_000
        const targetStart = new Date(startAt).getTime()
        return targetStart < existingEnd && targetStart + current.durationMinutes * 60_000 > existingStart
      })
      if (hasConflict) throw new Error('That time overlaps another confirmed appointment at this branch.')
    }
  }
  const updatedAt = now()
  const updatePayload: Record<string, unknown> = { status: to, updated_at: updatedAt, updated_by_staff_id: actorId(actor) }
  if (to === 'CONFIRMED' || to === 'RESCHEDULE_PROPOSED') updatePayload.confirmed_start_at = startAt
  if (to === 'CANCELLED') updatePayload.cancelled_at = updatedAt
  if (to === 'COMPLETED') updatePayload.completed_at = updatedAt
  const updated = await supabase.from('appointments').update(updatePayload).eq('id', id).select('*').single()
  if (updated.error) throw new Error('Unable to update appointment.')
  const history = await supabase.from('appointment_status_history').insert({
    appointment_id: id,
    from_status: from,
    to_status: to,
    changed_by: actorId(actor),
    note: payload.note?.trim() || null,
  })
  if (history.error) throw new Error('Appointment updated, but its status history could not be recorded.')
  const audit = await supabase.from('audit_logs').insert({
    actor_user_id: actorId(actor),
    action: 'APPOINTMENT_' + action.toUpperCase(),
    entity_type: 'appointment',
    entity_id: id,
    metadata: { from, to, note: payload.note },
  })
  if (audit.error) throw new Error('Appointment updated, but its audit entry could not be recorded.')
  if (to === 'COMPLETED') await supabase.from('patients').update({ last_visit_at: updatedAt, updated_at: updatedAt }).eq('id', current.patientId)
  const result = await getAppointment(id)
  if (result && ['CONFIRMED', 'RESCHEDULE_PROPOSED', 'CANCELLED', 'DECLINED', 'COMPLETED', 'NO_SHOW'].includes(to)) {
    await sendAppointmentStatusEmail({
      recipient: result.patient?.email,
      patientName: result.patient?.fullName || 'Patient',
      publicCode: result.publicCode,
      branchName: result.branch?.name,
      branchSlug: result.branch?.slug,
      serviceName: result.service?.name || BUSINESS.consultation,
      serviceSlug: result.service?.slug,
      requestedStartAt: result.requestedStartAt,
      confirmedStartAt: result.confirmedStartAt,
      status: to,
    })
  }
  return result
}

export async function listPatients(query?: string, branchId?: string) {
  if (!isSupabaseConfigured()) return listLocalPatients(query, branchId)
  const supabase = getSupabaseServiceClient()
  if (!supabase) throw databaseUnavailable()
  const [patientsResult, appointmentsResult, paymentsResult] = await Promise.all([
    supabase.from('patients').select('*').order('created_at', { ascending: false }),
    supabaseAppointmentRows(branchId && branchId !== 'ALL' ? { branchId } : undefined),
    supabase
      .from('payments')
      .select('*')
      .match(branchId && branchId !== 'ALL' ? { branch_id: branchId } : {})
      .order('created_at', { ascending: false }),
  ])
  if (patientsResult.error) throw new Error('Unable to access the patient database.')
  if (paymentsResult.error) throw new Error('Unable to access the payments database.')
  const appointments = appointmentsResult.map(mapAppointment)
  const payments = asRows(paymentsResult.data).map(mapPayment)
  const normalized = query?.toLowerCase().trim()
  return asRows(patientsResult.data)
    .map(mapPatient)
    .filter((patient) => {
      if (branchId && branchId !== 'ALL') {
        const hasMatch = patient.preferredBranchId === branchId || appointments.some((a) => a.patientId === patient.id)
        if (!hasMatch) return false
      }
      return (
        !normalized ||
        patient.fullName.toLowerCase().includes(normalized) ||
        patient.phone.includes(normalized) ||
        patient.email?.toLowerCase().includes(normalized)
      )
    })
    .map((patient) => ({
      ...patient,
      appointments: appointments.filter((appointment) => appointment.patientId === patient.id),
      payments: payments.filter((payment) => payment.patientId === patient.id),
    }))
}

export async function getPatient(id: string) {
  if (!isSupabaseConfigured()) return getLocalPatient(id)
  if (!isUuid(id)) return null
  const supabase = getSupabaseServiceClient()
  if (!supabase) throw databaseUnavailable()
  const result = await supabase.from('patients').select('*').eq('id', id).maybeSingle()
  if (result.error) throw new Error('Unable to access the patient database.')
  if (!result.data) return null
  const patient = mapPatient(result.data)
  const [appointments, paymentsResult] = await Promise.all([
    supabaseAppointmentRows({ patientId: id }),
    supabase.from('payments').select('*').eq('patient_id', id).order('created_at', { ascending: false }),
  ])
  if (paymentsResult.error) throw new Error('Unable to access the payments database.')
  return {
    ...patient,
    appointments: appointments.map(mapAppointment),
    payments: asRows(paymentsResult.data).map(mapPayment),
  }
}

export async function listPayments(branchId?: string) {
  if (!isSupabaseConfigured()) return listLocalPayments(branchId)
  const supabase = getSupabaseServiceClient()
  if (!supabase) throw databaseUnavailable()
  let query = supabase.from('payments').select('*, patients(*), branches(*)').order('created_at', { ascending: false })
  if (branchId && branchId !== 'ALL') query = query.eq('branch_id', branchId)
  const result = await query
  if (result.error) throw new Error('Unable to access the payments database.')
  return asRows(result.data).map((row) => ({
    ...mapPayment(row),
    patient: Object.keys(relatedRow(row, 'patients')).length ? mapPatient(relatedRow(row, 'patients')) : undefined,
    branch: Object.keys(relatedRow(row, 'branches')).length ? mapBranch(relatedRow(row, 'branches')) : undefined,
  }))
}

export async function createPayment(
  input: { appointmentId?: string; patientId: string; branchId: string; amount: number; paymentMethod: PaymentMethod; status: PaymentStatus; referenceNumber?: string },
  actor?: SessionActor,
) {
  if (!isSupabaseConfigured()) return createLocalPayment(input, actor)
  const supabase = getSupabaseServiceClient()
  if (!supabase) throw databaseUnavailable()
  const result = await supabase
    .from('payments')
    .insert({
      appointment_id: input.appointmentId ?? null,
      patient_id: input.patientId,
      branch_id: input.branchId,
      amount: input.amount,
      payment_method: input.paymentMethod,
      status: input.status,
      reference_number: input.referenceNumber?.trim() || null,
      paid_at: input.status === 'PAID' || input.status === 'PARTIAL' ? now() : null,
      created_by: actorId(actor),
    })
    .select('*')
    .single()
  if (result.error) throw new Error('Unable to record payment.')
  await supabase.from('audit_logs').insert({
    actor_user_id: actorId(actor),
    action: 'PAYMENT_RECORDED',
    entity_type: 'payment',
    entity_id: result.data.id,
    metadata: { amount: input.amount, method: input.paymentMethod, status: input.status },
  })
  return mapPayment(result.data)
}

function mapInventoryItem(value: unknown) {
  const row = asRow(value)
  return {
    id: stringValue(row.id),
    name: stringValue(row.name),
    sku: optionalString(row.sku),
    unit: stringValue(row.unit),
    reorderLevel: numberValue(row.reorder_level),
    isActive: booleanValue(row.is_active, true),
    createdAt: stringValue(row.created_at),
    updatedAt: stringValue(row.updated_at),
  } satisfies InventoryItem
}

function mapInventoryStock(value: unknown) {
  const row = asRow(value)
  return {
    branchId: stringValue(row.branch_id),
    inventoryItemId: stringValue(row.inventory_item_id),
    quantity: numberValue(row.quantity),
    updatedAt: stringValue(row.updated_at),
  } satisfies InventoryStock
}

function mapInventoryMovement(value: unknown) {
  const row = asRow(value)
  return {
    id: stringValue(row.id),
    branchId: stringValue(row.branch_id),
    inventoryItemId: stringValue(row.inventory_item_id),
    type: stringValue(row.type) as InventoryMovement['type'],
    quantity: numberValue(row.quantity),
    reason: stringValue(row.reason),
    appointmentId: optionalString(row.appointment_id),
    createdBy: optionalString(row.created_by),
    createdAt: stringValue(row.created_at),
  } satisfies InventoryMovement
}

export async function listInventory() {
  if (!isSupabaseConfigured()) return listLocalInventory()
  const supabase = getSupabaseServiceClient()
  if (!supabase) throw databaseUnavailable()
  const [items, stock] = await Promise.all([
    supabase.from('inventory_items').select('*').order('name', { ascending: true }),
    supabase.from('inventory_stock').select('*, branches(*)'),
  ])
  if (items.error || stock.error) throw new Error('Unable to access the inventory database.')
  const stockRows = asRows(stock.data)
  return asRows(items.data).map((item) => ({
    ...mapInventoryItem(item),
    stock: stockRows
      .filter((row) => stringValue(row.inventory_item_id) === stringValue(asRow(item).id))
      .map((row) => ({ ...mapInventoryStock(row), branch: Object.keys(relatedRow(row, 'branches')).length ? mapBranch(relatedRow(row, 'branches')) : undefined })),
  }))
}

export async function createInventoryItem(
  input: { name: string; unit: string; reorderLevel: number; sku?: string },
  actor?: SessionActor,
) {
  if (!isSupabaseConfigured()) return createLocalInventoryItem(input, actor)
  const supabase = getSupabaseServiceClient()
  if (!supabase) throw databaseUnavailable()
  const result = await supabase
    .from('inventory_items')
    .insert({ name: input.name.trim(), unit: input.unit.trim(), reorder_level: input.reorderLevel, sku: input.sku?.trim() || null })
    .select('*')
    .single()
  if (result.error) throw new Error('Unable to create inventory item.')
  await supabase.from('audit_logs').insert({
    actor_user_id: actorId(actor),
    action: 'INVENTORY_ITEM_CREATED',
    entity_type: 'inventory_item',
    entity_id: result.data.id,
    metadata: { name: input.name.trim() },
  })
  return mapInventoryItem(result.data)
}

export async function moveInventory(
  input: { itemId: string; branchId: string; type: 'IN' | 'OUT' | 'ADJUSTMENT'; quantity: number; reason: string },
  actor?: SessionActor,
) {
  assertValidMovementQuantity(input.type, input.quantity)
  if (!isSupabaseConfigured()) return moveLocalInventory(input, actor)
  const supabase = getSupabaseServiceClient()
  if (!supabase) throw databaseUnavailable()
  const existing = await supabase.from('inventory_stock').select('*').eq('inventory_item_id', input.itemId).eq('branch_id', input.branchId).maybeSingle()
  if (existing.error) throw new Error('Unable to read inventory stock.')
  const current = existing.data ? numberValue(existing.data.quantity) : 0
  const next = input.type === 'IN' ? current + input.quantity : input.type === 'OUT' ? current - input.quantity : input.quantity
  if (next < 0) throw new Error('Stock cannot go below zero.')
  const stock = await supabase
    .from('inventory_stock')
    .upsert({ inventory_item_id: input.itemId, branch_id: input.branchId, quantity: next, updated_at: now() }, { onConflict: 'branch_id,inventory_item_id' })
  if (stock.error) throw new Error('Unable to update inventory stock.')
  const movement = await supabase
    .from('inventory_movements')
    .insert({
      inventory_item_id: input.itemId,
      branch_id: input.branchId,
      type: input.type,
      quantity: input.quantity,
      reason: input.reason.trim(),
      created_by: actorId(actor),
    })
    .select('*')
    .single()
  if (movement.error) throw new Error('Stock updated, but the movement could not be recorded.')
  await supabase.from('audit_logs').insert({
    actor_user_id: actorId(actor),
    action: 'INVENTORY_MOVEMENT_RECORDED',
    entity_type: 'inventory_item',
    entity_id: input.itemId,
    metadata: { branchId: input.branchId, type: input.type, quantity: input.quantity },
  })
  return mapInventoryMovement(movement.data)
}

export async function listServices() {
  if (!isSupabaseConfigured()) return listLocalServices()
  const supabase = getSupabaseServiceClient()
  if (!supabase) throw databaseUnavailable()
  const result = await supabase.from('services').select('*').order('name', { ascending: true })
  if (result.error) throw new Error('Unable to access the services database.')
  return asRows(result.data).map(mapService)
}

export async function listPublicServices() {
  try {
    const services = await listServices()
    return services.filter((service) => service.isActive)
  } catch {
    return SERVICES.filter((service) => service.isActive)
  }
}

export async function updateService(id: string, patch: Partial<Service>, actor?: SessionActor) {
  if (!isSupabaseConfigured()) return updateLocalService(id, patch, actor)
  if (!isUuid(id)) throw new Error('Service not found.')
  const supabase = getSupabaseServiceClient()
  if (!supabase) throw databaseUnavailable()
  const payload: Record<string, unknown> = { updated_at: now() }
  if ('name' in patch && patch.name !== undefined) payload.name = patch.name
  if ('category' in patch && patch.category !== undefined) payload.category = patch.category
  if ('shortDescription' in patch && patch.shortDescription !== undefined) payload.short_description = patch.shortDescription
  if ('longDescription' in patch && patch.longDescription !== undefined) payload.long_description = patch.longDescription
  if ('defaultDurationMinutes' in patch && patch.defaultDurationMinutes !== undefined) payload.default_duration_minutes = patch.defaultDurationMinutes
  if ('price' in patch) payload.price = patch.price
  if ('isActive' in patch && patch.isActive !== undefined) payload.is_active = patch.isActive
  if ('isFeatured' in patch && patch.isFeatured !== undefined) payload.is_featured = patch.isFeatured
  const result = await supabase.from('services').update(payload).eq('id', id).select('*').single()
  if (result.error) throw new Error('Unable to update service.')
  await supabase.from('audit_logs').insert({
    actor_user_id: actorId(actor),
    action: 'SERVICE_UPDATED',
    entity_type: 'service',
    entity_id: id,
    metadata: { fields: Object.keys(patch) },
  })
  return mapService(result.data)
}

export async function listBranches() {
  if (!isSupabaseConfigured()) return readDb().branches
  const supabase = getSupabaseServiceClient()
  if (!supabase) throw databaseUnavailable()
  const result = await supabase.from('branches').select('*').order('name', { ascending: true })
  if (result.error) throw new Error('Unable to access the branches database.')
  return asRows(result.data).map(mapBranch)
}

export async function listPublicBranches() {
  try {
    const branches = await listBranches()
    return branches.length > 0 ? branches : BRANCHES
  } catch {
    return BRANCHES
  }
}

export async function updateBranch(id: string, patch: Partial<Branch>, actor?: SessionActor) {
  if (!isSupabaseConfigured()) return updateLocalBranch(id, patch, actor)
  if (!isUuid(id)) throw new Error('Branch not found.')
  const supabase = getSupabaseServiceClient()
  if (!supabase) throw databaseUnavailable()
  const payload: Record<string, unknown> = { updated_at: now() }
  if ('mapsUrl' in patch) payload.maps_url = patch.mapsUrl ?? null
  if ('googleReviewUrl' in patch) payload.google_review_url = patch.googleReviewUrl ?? null
  const result = await supabase.from('branches').update(payload).eq('id', id).select('*').single()
  if (result.error) throw new Error('Unable to update branch.')
  await supabase.from('audit_logs').insert({
    actor_user_id: actorId(actor),
    action: 'BRANCH_UPDATED',
    entity_type: 'branch',
    entity_id: id,
    metadata: { fields: Object.keys(patch) },
  })
  return mapBranch(result.data)
}

export async function listStaff() {
  if (!isSupabaseConfigured()) return readDb().staff
  const supabase = getSupabaseServiceClient()
  if (!supabase) throw databaseUnavailable()
  const result = await supabase.from('staff_profiles').select('*').order('full_name', { ascending: true })
  if (result.error) throw new Error('Unable to access the staff database.')
  return asRows(result.data).map((row) => ({
    id: stringValue(row.id),
    email: stringValue(row.email),
    fullName: stringValue(row.full_name),
    role: stringValue(row.role) as Role,
    branchId: optionalString(row.branch_id),
    isActive: booleanValue(row.is_active, true),
    mustChangePassword: booleanValue(row.must_change_password),
  } satisfies StaffProfile))
}

export async function dashboardSnapshotData(branchId?: string) {
  if (!isSupabaseConfigured()) return dashboardSnapshot(branchId)
  const [appointments, payments, inventory] = await Promise.all([
    listAppointments(branchId && branchId !== 'ALL' ? { branchId } : undefined),
    listPayments(branchId),
    listInventory(),
  ])
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: BUSINESS.timezone }).format(new Date())
  const dayAppointments = appointments.filter(
    (appointment) => new Intl.DateTimeFormat('en-CA', { timeZone: BUSINESS.timezone }).format(new Date(appointment.confirmedStartAt ?? appointment.requestedStartAt)) === today,
  )
  const paymentsToday = payments.filter(
    (payment) => payment.paidAt && new Intl.DateTimeFormat('en-CA', { timeZone: BUSINESS.timezone }).format(new Date(payment.paidAt)) === today && payment.status === 'PAID',
  )
  return {
    today: dayAppointments,
    counts: {
      today: dayAppointments.length,
      pending: appointments.filter((item) => item.status === 'PENDING_REVIEW').length,
      confirmed: dayAppointments.filter((item) => item.status === 'CONFIRMED').length,
      checkedIn: dayAppointments.filter((item) => item.status === 'CHECKED_IN').length,
      completed: dayAppointments.filter((item) => item.status === 'COMPLETED').length,
      noShow: dayAppointments.filter((item) => item.status === 'NO_SHOW').length,
      payments: paymentsToday.reduce((sum, payment) => sum + payment.amount, 0),
      lowStock: inventory.reduce(
        (count, item) =>
          count +
          item.stock.filter((stock) => (!branchId || branchId === 'ALL' || stock.branchId === branchId) && stock.quantity <= item.reorderLevel).length,
        0,
      ),
    },
  }
}

export async function reportsSnapshot(branchId?: string) {
  if (!isSupabaseConfigured()) {
    const db = readDb()
    const branches = !branchId || branchId === 'ALL' ? db.branches : db.branches.filter((branch) => branch.id === branchId)
    const appointments = listLocalAppointments(branchId && branchId !== 'ALL' ? { branchId } : undefined)
    const paymentRecords = listLocalPayments(branchId)
    const byStatus = Object.fromEntries(
      ['PENDING_REVIEW', 'CONFIRMED', 'RESCHEDULE_PROPOSED', 'CHECKED_IN', 'IN_TREATMENT', 'COMPLETED', 'CANCELLED', 'DECLINED', 'NO_SHOW'].map((status) => [
        status,
        appointments.filter((appointment) => appointment.status === status).length,
      ]),
    )
    const branchComparison = branches.map((branch) => ({
      branch: branch.name,
      appointments: appointments.filter((appointment) => appointment.branchId === branch.id).length,
      completed: appointments.filter((appointment) => appointment.branchId === branch.id && appointment.status === 'COMPLETED').length,
      payments: paymentRecords.filter((payment) => payment.branchId === branch.id && payment.status === 'PAID').reduce((sum, payment) => sum + payment.amount, 0),
    }))
    return {
      byStatus,
      branchComparison,
      payments: paymentRecords.filter((payment) => payment.status === 'PAID').reduce((sum, payment) => sum + payment.amount, 0),
      appointments,
      paymentRecords,
      branches,
    }
  }
  const [appointments, payments, allBranches] = await Promise.all([
    listAppointments(branchId && branchId !== 'ALL' ? { branchId } : undefined),
    listPayments(branchId),
    listBranches(),
  ])
  const branches = !branchId || branchId === 'ALL' ? allBranches : allBranches.filter((branch) => branch.id === branchId)
  const byStatus = Object.fromEntries(
    ['PENDING_REVIEW', 'CONFIRMED', 'RESCHEDULE_PROPOSED', 'CHECKED_IN', 'IN_TREATMENT', 'COMPLETED', 'CANCELLED', 'DECLINED', 'NO_SHOW'].map((status) => [
      status,
      appointments.filter((appointment) => appointment.status === status).length,
    ]),
  )
  const branchComparison = branches.map((branch) => ({
    branch: branch.name,
    appointments: appointments.filter((appointment) => appointment.branchId === branch.id).length,
    completed: appointments.filter((appointment) => appointment.branchId === branch.id && appointment.status === 'COMPLETED').length,
    payments: payments.filter((payment) => payment.branchId === branch.id && payment.status === 'PAID').reduce((sum, payment) => sum + payment.amount, 0),
  }))
  return {
    byStatus,
    branchComparison,
    payments: payments.filter((payment) => payment.status === 'PAID').reduce((sum, payment) => sum + payment.amount, 0),
    appointments,
    paymentRecords: payments,
    branches,
  }
}
