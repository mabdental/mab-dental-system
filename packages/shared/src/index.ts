export type Role =
  | 'SUPER_ADMIN'
  | 'BRANCH_MANAGER'
  | 'RECEPTIONIST'
  | 'DENTIST'
  | 'CASHIER'
  | 'INVENTORY_STAFF'

export type AppointmentStatus =
  | 'PENDING_REVIEW'
  | 'CONFIRMED'
  | 'RESCHEDULE_PROPOSED'
  | 'CANCELLED'
  | 'DECLINED'
  | 'CHECKED_IN'
  | 'IN_TREATMENT'
  | 'COMPLETED'
  | 'NO_SHOW'

export type PaymentStatus = 'UNPAID' | 'PARTIAL' | 'PAID' | 'VOID' | 'REFUNDED'
export type PaymentMethod = 'Cash' | 'GCash' | 'Maya' | 'Bank Transfer' | 'Card' | 'Other'

export const PAYMENT_STATUSES: PaymentStatus[] = ['UNPAID', 'PARTIAL', 'PAID', 'VOID', 'REFUNDED']
export const PAYMENT_METHODS: PaymentMethod[] = ['Cash', 'GCash', 'Maya', 'Bank Transfer', 'Card', 'Other']
export const APPOINTMENT_STATUSES: AppointmentStatus[] = [
  'PENDING_REVIEW',
  'CONFIRMED',
  'RESCHEDULE_PROPOSED',
  'CHECKED_IN',
  'IN_TREATMENT',
  'COMPLETED',
  'CANCELLED',
  'DECLINED',
  'NO_SHOW',
]

export type Branch = {
  id: string
  slug: string
  name: string
  shortName: string
  address: string
  plusCode: string
  latitude?: number
  longitude?: number
  smartPhone: string
  globePhone: string
  mapsUrl?: string
  googleBusinessProfileUrl?: string
  googleReviewUrl?: string
  isGoogleBusinessVerified: boolean
  imageUrl: string
}

export type Service = {
  id: string
  slug: string
  name: string
  category: string
  shortDescription: string
  longDescription: string
  defaultDurationMinutes: number
  price: number | null
  isActive: boolean
  isFeatured: boolean
  imageUrl: string
  concernTags: string[]
  processSteps: string[]
  faq: { question: string; answer: string }[]
}

export type Patient = {
  id: string
  fullName: string
  phone: string
  phoneNormalized: string
  email?: string
  preferredBranchId?: string
  createdAt: string
  updatedAt: string
  lastVisitAt?: string
}

export type Appointment = {
  id: string
  publicCode: string
  patientId: string
  branchId: string
  serviceId?: string
  concernText?: string
  requestedStartAt: string
  confirmedStartAt?: string
  durationMinutes: number
  status: AppointmentStatus
  source: 'PUBLIC' | 'STAFF'
  patientMessage?: string
  internalNote?: string
  assignedDentistId?: string
  createdByStaffId?: string
  updatedByStaffId?: string
  createdAt: string
  updatedAt: string
  cancelledAt?: string
  completedAt?: string
  statusHistory: {
    id: string
    fromStatus?: AppointmentStatus
    toStatus: AppointmentStatus
    changedBy?: string
    note?: string
    createdAt: string
  }[]
}

export type Payment = {
  id: string
  appointmentId?: string
  patientId: string
  branchId: string
  amount: number
  paymentMethod: PaymentMethod
  status: PaymentStatus
  referenceNumber?: string
  paidAt?: string
  createdBy?: string
  createdAt: string
}

export type InventoryItem = {
  id: string
  name: string
  sku?: string
  unit: string
  reorderLevel: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export type InventoryStock = {
  branchId: string
  inventoryItemId: string
  quantity: number
  updatedAt: string
}

export type InventoryMovement = {
  id: string
  branchId: string
  inventoryItemId: string
  type: 'IN' | 'OUT' | 'ADJUSTMENT'
  quantity: number
  reason: string
  appointmentId?: string
  createdBy?: string
  createdAt: string
}

export type StaffProfile = {
  id: string
  email: string
  fullName: string
  role: Role
  branchId?: string
  isActive: boolean
  mustChangePassword: boolean
}

export type AuditLog = {
  id: string
  actorUserId?: string
  action: string
  entityType: string
  entityId?: string
  metadata?: Record<string, unknown>
  createdAt: string
}

export const BUSINESS = {
  name: 'M.A.B. Dental Clinic',
  tagline: 'Your Smile is Our Masterpiece.',
  timezone: 'Asia/Manila',
  consultation: 'Free Consultation and Assessment',
  email: 'mabdntlclnc@gmail.com',
  hours: {
    weekdayLabel: 'Monday–Saturday',
    weekday: '8:00 AM–8:00 PM',
    sunday: 'Strictly by appointment',
  },
} as const

export const OFFICIAL_FACEBOOK_PAGE = 'https://www.facebook.com/profile.php?id=61583007269622'

export const SOCIAL_LINKS = {
  messenger: process.env.NEXT_PUBLIC_MESSENGER_URL || OFFICIAL_FACEBOOK_PAGE,
  facebook: process.env.NEXT_PUBLIC_FACEBOOK_URL || OFFICIAL_FACEBOOK_PAGE,
  instagram: process.env.NEXT_PUBLIC_INSTAGRAM_URL || 'https://www.instagram.com/mab_dentalclinic?stkn=MTRwYnd1cW0xYjN3bg==',
  tiktok: process.env.NEXT_PUBLIC_TIKTOK_URL || 'https://www.tiktok.com/@mab.dental.clinic?_r=1&_t=ZS-99ZrBplCrBa',
} as const

export const BRANCHES: Branch[] = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    slug: 'valley-1',
    name: 'Valley 1 Branch',
    shortName: 'Valley 1',
    address: '138-C Barangay San Antonio, Valley 1, Parañaque City',
    plusCode: 'F2CC+3J Parañaque, Metro Manila',
    latitude: 14.4701638,
    longitude: 121.0215762,
    smartPhone: '0968 312 5797',
    globePhone: '0915 695 6460',
    mapsUrl: 'https://maps.app.goo.gl/S1VQdmnS4mLz2tjdA',
    googleReviewUrl: 'https://g.page/r/CZHke-5ErCgREBM/review',
    isGoogleBusinessVerified: true,
    imageUrl: '/images/clinic-signage.jpg',
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    slug: 'bf-irineville',
    name: 'BF Homes / Irineville Branch',
    shortName: 'BF Homes / Irineville',
    address: 'Blk 4 Lot 13 Doña Irenea Ave., Irineville 1, BF Homes, Parañaque City',
    plusCode: 'F22M+QQ5 Parañaque, Metro Manila',
    latitude: 14.4520067,
    longitude: 121.0344907,
    smartPhone: '0961 608 4124',
    globePhone: '0954 438 5175',
    mapsUrl: 'https://maps.app.goo.gl/W5GQ2EhJABLsnN7q6',
    isGoogleBusinessVerified: false,
    imageUrl: '/images/clinic-reception.jpg',
  },
]

const CATEGORY_IMAGE_MAP: Record<string, string> = {
  'Preventive / Periodontal': '/images/service-oral-prophylaxis.jpg',
  'Restorative / Endodontic': '/images/service-root-canal-therapy.jpg',
  Orthodontic: '/images/service-orthodontic-treatment.jpg',
  'Cosmetic / Prosthodontic': '/images/service-veneers.jpg',
  'Surgical / Replacement': '/images/service-dental-implant.jpg',
  Pediatric: '/images/service-pediatric-dentistry.jpg',
  Consultation: '/images/hero-treatment-suite.jpg',
}

export const SERVICE_IMAGE_MAP: Record<string, string> = {
  'oral-prophylaxis': '/images/service-oral-prophylaxis.jpg',
  'teeth-whitening': '/images/service-teeth-whitening.jpg',
  'deep-scaling-root-planing': '/images/service-deep-scaling-root-planing.jpg',
  'pit-and-fissure-sealant': '/images/service-pit-and-fissure-sealant.jpg',
  'periodontal-treatment': '/images/service-periodontal-treatment.jpg',
  'composite-restoration': '/images/service-composite-restoration.jpg',
  pulpotomy: '/images/service-pulpotomy.jpg',
  pulpectomy: '/images/service-pulpectomy.jpg',
  'root-canal-therapy': '/images/service-root-canal-therapy.jpg',
  'stainless-steel-crown': '/images/service-stainless-steel-crown.jpg',
  'crowns-fixed-bridge': '/images/service-crowns-fixed-bridge.jpg',
  'tooth-extraction': '/images/service-tooth-extraction.jpg',
  'dental-implant': '/images/service-dental-implant.jpg',
  dentures: '/images/service-dentures.jpg',
  veneers: '/images/service-veneers.jpg',
  'gum-contouring': '/images/service-gum-contouring.jpg',
  'orthodontic-treatment': '/images/service-orthodontic-treatment.jpg',
  retainer: '/images/service-retainer.jpg',
  expander: '/images/service-expander.jpg',
  'mouth-guard': '/images/service-mouth-guard.jpg',
  'pediatric-dentistry': '/images/service-pediatric-dentistry.jpg',
}

export function getServiceImageForCategory(category: string): string {
  return CATEGORY_IMAGE_MAP[category] ?? '/images/service-oral-prophylaxis.jpg'
}

export function getServiceImage(slug: string, category: string): string {
  return SERVICE_IMAGE_MAP[slug] ?? getServiceImageForCategory(category)
}

const rootCanalFaq = [
  { question: 'Is root canal therapy painful?', answer: 'Modern numbing techniques are used to keep you comfortable. Your dentist will explain what to expect after examining your tooth.' },
  { question: 'How long does the procedure take?', answer: 'Timing depends on the tooth and the treatment plan. Your dentist can give you a clearer estimate during your assessment.' },
  { question: 'Will I need a crown after a root canal?', answer: 'Some treated teeth benefit from additional restoration. Your dentist will recommend the appropriate way to protect the tooth.' },
  { question: 'Are there alternatives to root canal therapy?', answer: 'The right options depend on the condition of the tooth. A dentist can discuss available treatments after an evaluation.' },
]

const genericFaq = [
  { question: 'How do I know which treatment is right for me?', answer: 'Choose a free consultation if you are unsure. A dentist will assess your needs and explain suitable options.' },
  { question: 'Can I ask about treatment costs?', answer: 'Yes. Message our Facebook page for general guidance, or ask during your assessment because recommended treatments vary by case.' },
]

const serviceSeed = [
  ['oral-prophylaxis', 'Oral Prophylaxis', 'Preventive / Periodontal', 'Keep your smile healthy with professional cleaning and plaque removal.'],
  ['teeth-whitening', 'Teeth Whitening', 'Preventive / Periodontal', 'A brighter, more confident smile with dentist-guided whitening.'],
  ['deep-scaling-root-planing', 'Deep Scaling & Root Planing', 'Preventive / Periodontal', 'Treat gum concerns with thorough deep cleaning.'],
  ['pit-and-fissure-sealant', 'Pit and Fissure Sealant', 'Preventive / Periodontal', 'Help protect hard-to-clean grooves from decay.'],
  ['periodontal-treatment', 'Periodontal Treatment', 'Preventive / Periodontal', 'Care for your gums and supporting structures.'],
  ['composite-restoration', 'Composite Restoration', 'Restorative / Endodontic', 'Repair cavities with natural-looking tooth-colored fillings.'],
  ['pulpotomy', 'Pulpotomy', 'Restorative / Endodontic', 'A focused treatment for an affected portion of the tooth pulp.'],
  ['pulpectomy', 'Pulpectomy', 'Restorative / Endodontic', 'Remove affected pulp as part of a dentist-led treatment plan.'],
  ['root-canal-therapy', 'Root Canal Therapy', 'Restorative / Endodontic', 'Save your natural tooth and relieve pain from infected pulp.'],
  ['stainless-steel-crown', 'Stainless Steel Crown', 'Restorative / Endodontic', 'Durable crowns for children’s teeth when protection is needed.'],
  ['crowns-fixed-bridge', 'Crowns & Fixed Bridge', 'Restorative / Endodontic', 'Restore strength and function with high-quality crowns and bridges.'],
  ['tooth-extraction', 'Tooth Extraction', 'Surgical / Replacement', 'Safe, thoughtful extraction when a tooth cannot be saved.'],
  ['dental-implant', 'Dental Implant', 'Surgical / Replacement', 'A long-lasting option for replacing missing teeth.'],
  ['dentures', 'Dentures', 'Cosmetic / Prosthodontic', 'Comfortable, natural-looking solutions for missing teeth.'],
  ['veneers', 'Veneers', 'Cosmetic / Prosthodontic', 'Enhance your smile with carefully planned veneers.'],
  ['gum-contouring', 'Gum Contouring', 'Cosmetic / Prosthodontic', 'Refine the appearance of your smile with gum contouring.'],
  ['orthodontic-treatment', 'Orthodontic Treatment', 'Orthodontic', 'Straighter smiles with a dentist-guided treatment plan.'],
  ['retainer', 'Retainer', 'Orthodontic', 'Help maintain alignment after orthodontic treatment.'],
  ['expander', 'Expander', 'Orthodontic', 'Support jaw and dental development when clinically appropriate.'],
  ['mouth-guard', 'Mouth Guard', 'Orthodontic', 'Protect teeth during sport or while managing nighttime grinding.'],
  ['pediatric-dentistry', 'Pediatric Dentistry', 'Pediatric', 'Gentle, friendly care for children’s growing smiles.'],
] as const

export const SERVICES: Service[] = serviceSeed.map(([slug, name, category, shortDescription], index) => ({
  id: '33333333-3333-4333-8333-' + String(index + 1).padStart(12, '0'),
  slug,
  name,
  category,
  shortDescription,
  longDescription:
    name === 'Root Canal Therapy'
      ? 'Root canal therapy is a dentist-led treatment that removes infected or damaged pulp, cleans and disinfects the root canals, and seals the tooth to help preserve natural function.'
      : name + ' is available as part of a personalized care plan. Your dentist will assess your needs and explain what the treatment may involve.',
  defaultDurationMinutes: 60,
  price: null,
  isActive: true,
  isFeatured: index < 6,
  imageUrl: getServiceImage(slug, category),
  concernTags:
    category === 'Preventive / Periodontal'
      ? name === 'Teeth Whitening'
        ? ['I want to improve my smile', 'I want cleaner teeth']
        : ['I want cleaner teeth']
      : category === 'Orthodontic'
        ? ['I want straighter teeth']
        : category === 'Surgical / Replacement'
          ? name === 'Tooth Extraction'
            ? ['I have tooth pain', 'I have missing teeth']
            : ['I have missing teeth']
          : category === 'Pediatric'
            ? ['My child needs dental care']
            : category === 'Restorative / Endodontic'
              ? ['Root Canal Therapy', 'Pulpotomy', 'Pulpectomy'].includes(name)
                ? ['I have tooth pain']
                : ['I want to improve my smile', 'I’m not sure']
              : ['I want to improve my smile', 'I’m not sure'],
  processSteps:
    name === 'Root Canal Therapy'
      ? ['Examination & diagnosis', 'Cleaning & disinfection', 'Shaping & sealing', 'Restoration']
      : ['Assessment', 'Personalized treatment plan', 'Care delivered by the clinic team'],
  faq: name === 'Root Canal Therapy' ? rootCanalFaq : genericFaq,
}))

export const CONSULTATION_SERVICE: Service = {
  id: 'service-consultation',
  slug: 'consultation',
  name: 'Consultation / I’m not sure',
  category: 'Consultation',
  shortDescription: BUSINESS.consultation,
  longDescription: 'Not sure what to book? Start with a free consultation and assessment so the clinic team can understand what you need.',
  defaultDurationMinutes: 30,
  price: null,
  isActive: true,
  isFeatured: false,
  imageUrl: '/images/hero-treatment-suite.jpg',
  concernTags: ['I’m not sure'],
  processSteps: ['Share your concern', 'Meet with the clinic team', 'Discuss next steps'],
  faq: genericFaq,
}

export const SERVICE_CATEGORIES = [
  'All',
  'Preventive / Periodontal',
  'Restorative / Endodontic',
  'Orthodontic',
  'Cosmetic / Prosthodontic',
  'Surgical / Replacement',
  'Pediatric',
] as const

export const CONCERNS = [
  'I want cleaner teeth',
  'I want straighter teeth',
  'I have tooth pain',
  'I have missing teeth',
  'I want to improve my smile',
  'My child needs dental care',
  'I’m not sure',
] as const

export const INQUIRY_TOPICS = [
  'Book an appointment',
  'Free consultation & assessment',
  'Ask about treatment pricing',
  'Sunday by-appointment request',
  'Reschedule or branch question',
] as const

export const EQUIPMENT = [
  { id: 'chair', name: 'Ergonomic Chair', label: 'Dental Chair', detail: 'Supportive seating designed for a calmer, more relaxed visit.', imageUrl: '/images/hero-treatment-suite.jpg' },
  { id: 'light', name: 'Dental Light', label: 'Clinical Light', detail: 'Bright, focused illumination for precise and gentle treatment.', imageUrl: '/images/clinic-light.jpg' },
  { id: 'instruments', name: 'Instrument System', label: 'Instrument System', detail: 'Modern tools arranged for efficient, comfortable care.', imageUrl: '/images/clinic-instruments.jpg' },
  { id: 'rinse', name: 'Rinse System', label: 'Rinse System', detail: 'Convenient and hygienic support for a better treatment experience.', imageUrl: '/images/clinic-rinse.jpg' },
  { id: 'monitor', name: 'Monitor', label: 'Monitor / Display', detail: 'Clear visuals to help explain treatment and support informed care.', imageUrl: '/images/clinic-monitor.jpg' },
] as const

export const CLINIC_GALLERY = [
  { id: 'suite', label: 'Treatment suite', imageUrl: '/images/hero-treatment-suite.jpg' },
  { id: 'reception', label: 'Reception area', imageUrl: '/images/clinic-reception.jpg' },
  { id: 'signage', label: 'Clinic identity', imageUrl: '/images/clinic-signage.jpg' },
  { id: 'consultation', label: 'Clinical consultation', imageUrl: '/images/services-hero.jpg' },
] as const

export const PUBLIC_NAV = [
  { href: '/', label: 'Home' },
  { href: '/services', label: 'Services' },
  { href: '/locations', label: 'Locations' },
  { href: '/our-clinic', label: 'Our Clinic' },
  { href: '/reviews', label: 'Reviews' },
  { href: '/contact', label: 'Contact' },
] as const

export function getBranchBySlug(slug: string, branches: Branch[] = BRANCHES) {
  return branches.find((branch) => branch.slug === slug)
}

export function getServiceBySlug(slug: string, services: Service[] = SERVICES) {
  return services.find((service) => service.slug === slug) ?? (slug === CONSULTATION_SERVICE.slug ? CONSULTATION_SERVICE : undefined)
}

export function getDirectionsUrl(branch: Branch) {
  if (branch.mapsUrl && /^https?:\/\//i.test(branch.mapsUrl)) return branch.mapsUrl
  const destination = branch.latitude && branch.longitude
    ? String(branch.latitude) + ',' + String(branch.longitude)
    : branch.address + ', ' + branch.plusCode
  return 'https://www.google.com/maps/dir/?api=1&destination=' + encodeURIComponent(destination)
}

export function getMapEmbedUrl(branch: Branch) {
  const query = branch.latitude && branch.longitude
    ? `${branch.latitude},${branch.longitude}`
    : `${branch.address}, ${branch.plusCode}`
  return `https://maps.google.com/maps?q=${encodeURIComponent(query)}&z=17&output=embed`
}

export function buildFacebookInquiryMessage(options: {
  branchName?: string
  topic?: string
  serviceName?: string
  preferredDate?: string
  preferredTime?: string
  patientName?: string
  note?: string
}) {
  const lines = ['Hi M.A.B. Dental Clinic!']
  if (options.topic) lines.push(`Inquiry: ${options.topic}`)
  if (options.branchName) lines.push(`Branch: ${options.branchName}`)
  if (options.serviceName) lines.push(`Service: ${options.serviceName}`)
  if (options.preferredDate) {
    lines.push(
      `Preferred schedule: ${options.preferredDate}${options.preferredTime ? ` at ${options.preferredTime}` : ''}`
    )
  }
  if (options.patientName?.trim()) lines.push(`Name: ${options.patientName.trim()}`)
  if (options.note?.trim()) lines.push(`Message: ${options.note.trim()}`)
  lines.push('Thank you!')
  return lines.join('\n')
}

export function normalizePhone(phone: string) {
  return phone.replace(/\D/g, '')
}

export function formatPeso(amount: number) {
  return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(amount)
}

export function getManilaDateString(date: Date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: BUSINESS.timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date)
  const year = parts.find((part) => part.type === 'year')?.value
  const month = parts.find((part) => part.type === 'month')?.value
  const day = parts.find((part) => part.type === 'day')?.value
  return year && month && day ? `${year}-${month}-${day}` : date.toISOString().slice(0, 10)
}

function addManilaDays(ymd: string, deltaDays: number) {
  const base = new Date(`${ymd}T12:00:00+08:00`)
  base.setUTCDate(base.getUTCDate() + deltaDays)
  return getManilaDateString(base)
}

function addManilaMonths(ymd: string, deltaMonths: number) {
  const [y, m, d] = ymd.split('-').map(Number)
  const target = new Date(Date.UTC(y, m - 1 + deltaMonths, Math.min(d, 28), 4, 0, 0))
  return getManilaDateString(target)
}

export function getManilaRangeBounds(range: string, customStart?: string, customEnd?: string): { start: Date | null; end: Date | null } {
  const today = getManilaDateString()
  if (range === 'custom') {
    const start = customStart ? new Date(`${customStart}T00:00:00+08:00`) : null
    const end = customEnd ? new Date(`${customEnd}T23:59:59.999+08:00`) : null
    return {
      start: start && !Number.isNaN(start.getTime()) ? start : null,
      end: end && !Number.isNaN(end.getTime()) ? end : null,
    }
  }
  if (range === 'ALL') return { start: null, end: null }
  let startYmd: string | null = null
  if (range === '1') startYmd = today
  else if (range === '7') startYmd = addManilaDays(today, -6)
  else if (range === '30') startYmd = addManilaDays(today, -29)
  else if (range === '3m') startYmd = addManilaMonths(today, -3)
  else if (range === '6m') startYmd = addManilaMonths(today, -6)
  return {
    start: startYmd ? new Date(`${startYmd}T00:00:00+08:00`) : null,
    end: null,
  }
}

export function isDateWithinManilaRange(value: string | undefined, bounds: { start: Date | null; end: Date | null }) {
  if (!value) return false
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return false
  return (!bounds.start || date >= bounds.start) && (!bounds.end || date <= bounds.end)
}
