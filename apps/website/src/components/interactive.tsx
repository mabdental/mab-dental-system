'use client'

import Link from 'next/link'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  CalendarDays,
  Check,
  Clock3,
  Copy,
  ExternalLink,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import {
  BUSINESS,
  CONCERNS,
  CONSULTATION_SERVICE,
  INQUIRY_TOPICS,
  PUBLIC_NAV,
  SOCIAL_LINKS,
  type Branch,
  type Service,
  buildFacebookInquiryMessage,
  getDirectionsUrl,
  getManilaDateString,
  getMapEmbedUrl,
} from '@mab/shared'

type InquiryPreset = {
  branchSlug?: string
  serviceSlug?: string
  topic?: string
}

type SiteInteractiveContextValue = {
  branches: Branch[]
  services: Service[]
  openFinder: () => void
  openInquiry: (preset?: InquiryPreset) => void
}

const SiteInteractiveContext = createContext<SiteInteractiveContextValue>({
  branches: [],
  services: [],
  openFinder: () => {},
  openInquiry: () => {},
})

export function useSiteInteractive() {
  return useContext(SiteInteractiveContext)
}

export function SiteInteractiveProvider({
  branches,
  services,
  children,
}: {
  branches: Branch[]
  services: Service[]
  children: React.ReactNode
}) {
  const [finderOpen, setFinderOpen] = useState(false)
  const [inquiryOpen, setInquiryOpen] = useState(false)
  const [inquiryPreset, setInquiryPreset] = useState<InquiryPreset>({})

  const openFinder = useCallback(() => {
    setInquiryOpen(false)
    setFinderOpen(true)
  }, [])

  const openInquiry = useCallback((preset: InquiryPreset = {}) => {
    setFinderOpen(false)
    setInquiryPreset(preset)
    setInquiryOpen(true)
  }, [])

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setInquiryOpen(false)
        setFinderOpen((current) => !current)
      }
      if (event.key === 'Escape') {
        setFinderOpen(false)
        setInquiryOpen(false)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const value = useMemo(
    () => ({ branches, services, openFinder, openInquiry }),
    [branches, services, openFinder, openInquiry],
  )

  return (
    <SiteInteractiveContext.Provider value={value}>
      {children}
      {finderOpen && (
        <CareFinderDrawer
          branches={branches}
          services={services}
          onClose={() => setFinderOpen(false)}
          onOpenInquiry={(preset) => openInquiry(preset)}
        />
      )}
      {inquiryOpen && (
        <FacebookInquiryDrawer
          branches={branches}
          services={services}
          initialBranch={inquiryPreset.branchSlug}
          initialService={inquiryPreset.serviceSlug}
          initialTopic={inquiryPreset.topic}
          onClose={() => setInquiryOpen(false)}
        />
      )}
    </SiteInteractiveContext.Provider>
  )
}

export function InquiryButton({
  className = 'btn btn-primary',
  branchSlug,
  serviceSlug,
  topic,
  children,
}: {
  className?: string
  branchSlug?: string
  serviceSlug?: string
  topic?: string
  children: React.ReactNode
}) {
  const { openInquiry } = useSiteInteractive()
  return (
    <button
      type="button"
      className={className}
      onClick={() => openInquiry({ branchSlug, serviceSlug, topic })}
    >
      {children}
    </button>
  )
}

export function CareFinderDrawer({
  branches,
  services,
  onClose,
  onOpenInquiry,
}: {
  branches: Branch[]
  services: Service[]
  onClose: () => void
  onOpenInquiry: (preset?: InquiryPreset) => void
}) {
  const [query, setQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const q = query.trim().toLowerCase()
  const matchedServices = useMemo(() => {
    if (!q) return services.slice(0, 6)
    return services.filter((service) =>
      [service.name, service.category, service.shortDescription, ...service.concernTags]
        .join(' ')
        .toLowerCase()
        .includes(q),
    )
  }, [q, services])

  const matchedBranches = useMemo(() => {
    if (!q) return branches
    return branches.filter((branch) =>
      [branch.name, branch.shortName, branch.address, branch.plusCode].join(' ').toLowerCase().includes(q),
    )
  }, [q, branches])

  const matchedConcerns = useMemo(() => {
    if (!q) return CONCERNS.slice(0, 4)
    return CONCERNS.filter((item) => item.toLowerCase().includes(q))
  }, [q])

  return (
    <div
      className="overlay-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="overlay-sheet finder-sheet" role="dialog" aria-modal="true" aria-label="Explore M.A.B. Dental Clinic">
        <div className="finder-head">
          <div className="finder-input-wrap">
            <Search size={18} />
            <input
              ref={inputRef}
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search treatments, branches, or concerns"
              aria-label="Search clinic website"
            />
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close search">
            <X size={20} />
          </button>
        </div>

        <div className="finder-body">
          <div className="finder-quick-links">
            {PUBLIC_NAV.map((item) => (
              <Link key={item.href} href={item.href} className="finder-pill" onClick={onClose}>
                {item.label}
              </Link>
            ))}
            <button
              type="button"
              className="finder-pill finder-pill-accent"
              onClick={() => onOpenInquiry({ topic: 'Book an appointment' })}
            >
              <MessageCircle size={14} /> Message Facebook
            </button>
          </div>

          {matchedServices.length > 0 && (
            <div className="finder-group">
              <h3>Treatments</h3>
              <div className="finder-list">
                {matchedServices.slice(0, 6).map((service) => (
                  <div className="finder-row" key={service.id}>
                    <Link href={`/services/${service.slug}`} className="finder-row-link" onClick={onClose}>
                      <strong>{service.name}</strong>
                      <span>{service.category} · {service.defaultDurationMinutes} min</span>
                    </Link>
                    <button
                      type="button"
                      className="text-action"
                      onClick={() => onOpenInquiry({ serviceSlug: service.slug, topic: 'Book an appointment' })}
                    >
                      Inquire
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {matchedBranches.length > 0 && (
            <div className="finder-group">
              <h3>Branches</h3>
              <div className="finder-list">
                {matchedBranches.map((branch) => (
                  <div className="finder-row" key={branch.id}>
                    <Link href={`/locations/${branch.slug}`} className="finder-row-link" onClick={onClose}>
                      <strong>{branch.name}</strong>
                      <span>{branch.address}</span>
                    </Link>
                    <a
                      href={getDirectionsUrl(branch)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-action"
                    >
                      Directions
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}

          {matchedConcerns.length > 0 && (
            <div className="finder-group">
              <h3>Start with a concern</h3>
              <div className="finder-concern-row">
                {matchedConcerns.map((concern) => (
                  <Link
                    key={concern}
                    href={`/services?concern=${encodeURIComponent(concern)}`}
                    className="finder-pill"
                    onClick={onClose}
                  >
                    {concern}
                  </Link>
                ))}
              </div>
            </div>
          )}

          {matchedServices.length === 0 && matchedBranches.length === 0 && matchedConcerns.length === 0 && (
            <div className="finder-empty">
              <p>No direct match for “{query}”.</p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => onOpenInquiry({ topic: 'Free consultation & assessment' })}
              >
                <MessageCircle size={16} /> Ask on Facebook
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function FacebookInquiryDrawer({
  branches,
  services,
  initialBranch,
  initialService,
  initialTopic,
  onClose,
}: {
  branches: Branch[]
  services: Service[]
  initialBranch?: string
  initialService?: string
  initialTopic?: string
  onClose: () => void
}) {
  return (
    <div
      className="overlay-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className="overlay-sheet inquiry-sheet" role="dialog" aria-modal="true" aria-label="Message M.A.B. Dental Clinic on Facebook">
        <div className="sheet-header">
          <div>
            <h2>Message our Facebook page</h2>
            <p>Prepare your details, copy the note, and send it directly to our clinic team.</p>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close inquiry helper">
            <X size={20} />
          </button>
        </div>
        <div className="sheet-body">
          <FacebookInquiryBuilder
            branches={branches}
            services={services}
            initialBranch={initialBranch}
            initialService={initialService}
            initialTopic={initialTopic}
            compact
          />
        </div>
      </div>
    </div>
  )
}

function isSundayInManila(date: string) {
  if (!date) return false
  const parsed = new Date(`${date}T12:00:00+08:00`)
  return !Number.isNaN(parsed.getTime()) && parsed.getUTCDay() === 0
}

function timeOptions() {
  return Array.from({ length: 23 }, (_, index) => {
    const total = 8 * 60 + index * 30
    const hours = Math.floor(total / 60)
    const minutes = total % 60
    return String(hours).padStart(2, '0') + ':' + String(minutes).padStart(2, '0')
  }).filter((value) => value <= '19:00')
}

function displayTime(value: string) {
  if (!value) return ''
  const [hours, minutes] = value.split(':').map(Number)
  const suffix = hours >= 12 ? 'PM' : 'AM'
  const hour = hours % 12 || 12
  return hour + ':' + String(minutes).padStart(2, '0') + ' ' + suffix
}

export function FacebookInquiryBuilder({
  branches,
  services,
  initialBranch = '',
  initialService = '',
  initialTopic = 'Book an appointment',
  compact = false,
}: {
  branches: Branch[]
  services: Service[]
  initialBranch?: string
  initialService?: string
  initialTopic?: string
  compact?: boolean
}) {
  const [branchSlug, setBranchSlug] = useState(
    branches.find((b) => b.slug === initialBranch)?.slug ?? '',
  )
  const [topic, setTopic] = useState(initialTopic)
  const [serviceSlug, setServiceSlug] = useState(
    initialService && (initialService === 'consultation' || services.some((s) => s.slug === initialService))
      ? initialService
      : '',
  )
  const [preferredDate, setPreferredDate] = useState('')
  const [preferredTime, setPreferredTime] = useState('')
  const [patientName, setPatientName] = useState('')
  const [note, setNote] = useState('')
  const [copied, setCopied] = useState(false)

  const selectedBranch = branches.find((item) => item.slug === branchSlug)
  const selectedService =
    serviceSlug === 'consultation'
      ? CONSULTATION_SERVICE
      : services.find((item) => item.slug === serviceSlug)
  const sundaySelected = isSundayInManila(preferredDate)

  const messageText = useMemo(
    () =>
      buildFacebookInquiryMessage({
        branchName: selectedBranch?.name || 'Either branch',
        topic,
        serviceName: selectedService?.name,
        preferredDate: preferredDate
          ? new Date(`${preferredDate}T12:00:00+08:00`).toLocaleDateString('en-PH', {
              dateStyle: 'medium',
              timeZone: BUSINESS.timezone,
            })
          : undefined,
        preferredTime: preferredTime ? displayTime(preferredTime) : undefined,
        patientName,
        note,
      }),
    [selectedBranch, topic, selectedService, preferredDate, preferredTime, patientName, note],
  )

  async function copyMessage() {
    try {
      await navigator.clipboard.writeText(messageText)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2600)
    } catch {
      const textarea = document.createElement('textarea')
      textarea.value = messageText
      document.body.appendChild(textarea)
      textarea.select()
      document.execCommand('copy')
      textarea.remove()
      setCopied(true)
      window.setTimeout(() => setCopied(false), 2600)
    }
  }

  return (
    <div className={compact ? 'inquiry-builder inquiry-builder-compact' : 'inquiry-builder'}>
      <div className="inquiry-fields">
        <div className="inquiry-block">
          <span className="field-label">Preferred branch</span>
          <div className="branch-pills" role="group" aria-label="Preferred branch">
            {branches.map((branch) => (
              <button
                key={branch.id}
                type="button"
                className={'pill-choice' + (branchSlug === branch.slug ? ' selected' : '')}
                onClick={() => setBranchSlug(branch.slug)}
              >
                {branch.shortName}
              </button>
            ))}
            <button
              type="button"
              className={'pill-choice' + (branchSlug === '' ? ' selected' : '')}
              onClick={() => setBranchSlug('')}
            >
              Either branch
            </button>
          </div>
        </div>

        <div className="field-row two-col">
          <label className="form-field">
            <span>How can we help?</span>
            <select value={topic} onChange={(event) => setTopic(event.target.value)}>
              {INQUIRY_TOPICS.map((item) => (
                <option key={item} value={item}>{item}</option>
              ))}
            </select>
          </label>
          <label className="form-field">
            <span>Treatment or concern</span>
            <select value={serviceSlug} onChange={(event) => setServiceSlug(event.target.value)}>
              <option value="">Not sure yet</option>
              <option value="consultation">Free consultation and assessment</option>
              {services.map((service) => (
                <option key={service.id} value={service.slug}>{service.name}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="field-row two-col">
          <label className="form-field">
            <span>Preferred date (optional)</span>
            <input
              type="date"
              min={getManilaDateString()}
              value={preferredDate}
              onChange={(event) => setPreferredDate(event.target.value)}
            />
          </label>
          <label className="form-field">
            <span>Preferred time (optional)</span>
            <select value={preferredTime} onChange={(event) => setPreferredTime(event.target.value)}>
              <option value="">Any open slot</option>
              {timeOptions().map((slot) => (
                <option key={slot} value={slot}>{displayTime(slot)}</option>
              ))}
            </select>
          </label>
        </div>

        {sundaySelected && (
          <div className="inline-callout inline-callout-amber">
            <Clock3 size={17} />
            <span>Sunday visits are strictly by appointment. Message our Facebook page so the team can confirm dentist availability.</span>
          </div>
        )}

        <div className="field-row two-col">
          <label className="form-field">
            <span>Your name (optional)</span>
            <input
              type="text"
              value={patientName}
              onChange={(event) => setPatientName(event.target.value)}
              placeholder="First name or full name"
              autoComplete="name"
            />
          </label>
          <label className="form-field">
            <span>Short note (optional)</span>
            <input
              type="text"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Sensitive tooth, braces check, etc."
            />
          </label>
        </div>
      </div>

      <div className="inquiry-preview">
        <div className="inquiry-preview-head">
          <strong>Your Facebook message</strong>
          <span>Not stored on this website</span>
        </div>
        <pre className="inquiry-message-box" aria-live="polite">{messageText}</pre>
        <div className="inquiry-actions">
          <button type="button" className="btn btn-outline" onClick={copyMessage}>
            {copied ? <Check size={16} /> : <Copy size={16} />}
            {copied ? 'Message copied' : 'Copy message'}
          </button>
          <a
            href={SOCIAL_LINKS.facebook}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-primary"
          >
            <MessageCircle size={16} /> Open Facebook Page
            <ExternalLink size={14} />
          </a>
        </div>
        <p className="inquiry-steps">
          Copy your message, open the M.A.B. Dental Clinic Facebook page, tap <strong>Message</strong>, and paste it in chat.
        </p>
      </div>
    </div>
  )
}

function matchesConcern(service: Service, concern: string) {
  if (service.concernTags.includes(concern)) return true
  if (concern === 'I have tooth pain') {
    return ['root-canal-therapy', 'tooth-extraction', 'pulpotomy', 'pulpectomy'].includes(service.slug)
  }
  return concern === 'I’m not sure'
}

export function SymptomCareMatcher({ services }: { services: Service[] }) {
  const [selected, setSelected] = useState<string>(CONCERNS[0])
  const { openInquiry } = useSiteInteractive()

  const matches = useMemo(() => {
    const filtered = services.filter((service) => matchesConcern(service, selected))
    return filtered.length > 0 ? filtered.slice(0, 4) : [CONSULTATION_SERVICE]
  }, [services, selected])

  return (
    <div className="matcher">
      <div className="matcher-chips" role="tablist" aria-label="Choose a dental concern">
        {CONCERNS.map((concern) => (
          <button
            key={concern}
            type="button"
            role="tab"
            aria-selected={selected === concern}
            className={'matcher-chip' + (selected === concern ? ' active' : '')}
            onClick={() => setSelected(concern)}
          >
            {concern}
          </button>
        ))}
      </div>

      <div className="matcher-results" role="tabpanel">
        {matches.map((service) => (
          <article className="matcher-card" key={service.id}>
            <div className="matcher-card-top">
              <span className="meta-muted">{service.category} · {service.defaultDurationMinutes} min</span>
              <h3>{service.name}</h3>
              <p>{service.shortDescription}</p>
            </div>
            <div className="matcher-card-actions">
              <Link
                href={service.slug === 'consultation' ? '/book?service=consultation' : `/services/${service.slug}`}
                className="text-action"
              >
                Explore details
              </Link>
              <button
                type="button"
                className="text-action text-action-accent"
                onClick={() =>
                  openInquiry({
                    serviceSlug: service.slug,
                    topic: 'Book an appointment',
                  })
                }
              >
                Ask on Facebook
              </button>
            </div>
          </article>
        ))}
      </div>
    </div>
  )
}

export function BranchMapExplorer({ branches }: { branches: Branch[] }) {
  const [activeSlug, setActiveSlug] = useState(branches[0]?.slug ?? 'valley-1')
  const { openInquiry } = useSiteInteractive()
  const active = branches.find((branch) => branch.slug === activeSlug) ?? branches[0]
  if (!active) return null

  return (
    <div className="map-explorer">
      <div className="map-explorer-panel">
        <div className="branch-switcher" role="tablist" aria-label="Clinic branches">
          {branches.map((branch) => (
            <button
              key={branch.id}
              type="button"
              role="tab"
              aria-selected={active.slug === branch.slug}
              className={'branch-tab' + (active.slug === branch.slug ? ' active' : '')}
              onClick={() => setActiveSlug(branch.slug)}
            >
              {branch.shortName}
            </button>
          ))}
        </div>

        <div className="map-branch-info">
          <h3>{active.name}</h3>
          <p className="map-address">
            <MapPin size={17} />
            <span>
              {active.address}
              <small>{active.plusCode}</small>
            </span>
          </p>

          <div className="map-facts">
            <div>
              <span>Hours</span>
              <strong>{BUSINESS.hours.weekdayLabel}, {BUSINESS.hours.weekday}</strong>
              <small>Sunday: {BUSINESS.hours.sunday}</small>
            </div>
            <div>
              <span>Phone</span>
              <div className="phone-links">
                <a href={'tel:' + active.smartPhone.replace(/\s/g, '')}>
                  <Phone size={14} /> Smart {active.smartPhone}
                </a>
                <a href={'tel:' + active.globePhone.replace(/\s/g, '')}>
                  <Phone size={14} /> Globe {active.globePhone}
                </a>
              </div>
            </div>
          </div>

          <div className="map-actions">
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => openInquiry({ branchSlug: active.slug, topic: 'Book an appointment' })}
            >
              <MessageCircle size={16} /> Message for {active.shortName}
            </button>
            <a
              href={getDirectionsUrl(active)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline"
            >
              <MapPin size={16} /> Open Google Maps
            </a>
          </div>

          <div className="map-secondary">
            <Link href={`/locations/${active.slug}`} className="text-action">
              Branch details
            </Link>
            {active.isGoogleBusinessVerified && active.googleReviewUrl ? (
              <a
                href={active.googleReviewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-action text-action-accent"
              >
                <Sparkles size={14} /> Leave a Google review
              </a>
            ) : (
              <span className="meta-muted">Google review link not yet published for this branch</span>
            )}
          </div>
        </div>
      </div>

      <div className="map-frame-wrap">
        <iframe
          key={active.id}
          src={getMapEmbedUrl(active)}
          title={`${active.name} map location`}
          loading="eager"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      </div>
    </div>
  )
}
