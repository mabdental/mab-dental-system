'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight, Maximize2, MessageCircle, Search, X } from 'lucide-react'
import {
  CLINIC_GALLERY,
  CONCERNS,
  EQUIPMENT,
  SERVICE_CATEGORIES,
  type Service,
} from '@mab/shared'
import { ServiceCard } from './site'
import { useSiteInteractive } from './interactive'

function serviceMatchesConcern(service: Service, concern: string) {
  if (service.concernTags.includes(concern)) return true
  if (concern === 'I have tooth pain') {
    return ['root-canal-therapy', 'tooth-extraction', 'pulpotomy', 'pulpectomy'].includes(service.slug)
  }
  return concern === 'I’m not sure'
}

export function ServiceExplorer({
  services,
  initialConcern = '',
}: {
  services: Service[]
  initialConcern?: string
}) {
  const [category, setCategory] = useState<string>('All')
  const [concern, setConcern] = useState<string>(initialConcern)
  const [search, setSearch] = useState<string>('')
  const { openInquiry } = useSiteInteractive()

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return services.filter((service) => {
      const matchesCategory = category === 'All' || service.category === category
      const matchesConcern = !concern || serviceMatchesConcern(service, concern)
      const matchesSearch =
        !q || [service.name, service.category, service.shortDescription].join(' ').toLowerCase().includes(q)
      return matchesCategory && matchesConcern && matchesSearch
    })
  }, [services, category, concern, search])

  return (
    <div className="explorer-shell">
      <div className="explorer-toolbar">
        <div className="filter-row" role="tablist" aria-label="Service categories">
          {SERVICE_CATEGORIES.map((item) => (
            <button
              type="button"
              role="tab"
              aria-selected={category === item}
              className={'filter-button' + (category === item ? ' selected' : '')}
              key={item}
              onClick={() => setCategory(item)}
            >
              {item.replace(' / ', ' · ')}
            </button>
          ))}
        </div>
        <div className="explorer-controls">
          <label className="inline-search">
            <Search size={16} />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Filter treatments"
              aria-label="Filter treatments"
            />
          </label>
          <label className="concern-select">
            <span className="sr-only">Explore by concern</span>
            <select value={concern} onChange={(event) => setConcern(event.target.value)}>
              <option value="">All concerns</option>
              {CONCERNS.map((item) => (
                <option value={item} key={item}>{item}</option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <div className="explorer-result-bar">
        <p>
          <strong>{filtered.length}</strong> treatments available
        </p>
        {(concern || search || category !== 'All') && (
          <button
            type="button"
            className="clear-filter"
            onClick={() => {
              setCategory('All')
              setConcern('')
              setSearch('')
            }}
          >
            Reset filters <X size={14} />
          </button>
        )}
      </div>

      <div className="service-grid">
        {filtered.map((service) => (
          <ServiceCard key={service.id} service={service} />
        ))}
      </div>

      {!filtered.length && (
        <div className="empty-state">
          <h3>Start with a free consultation.</h3>
          <p>
            A dentist can assess your concern in person and explain the right next step.
          </p>
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => openInquiry({ serviceSlug: 'consultation', topic: 'Free consultation & assessment' })}
          >
            <MessageCircle size={16} /> Ask on Facebook
          </button>
        </div>
      )}
    </div>
  )
}

export function EquipmentExplorer() {
  const [selectedId, setSelectedId] = useState<(typeof EQUIPMENT)[number]['id']>('chair')
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null)
  const selected = EQUIPMENT.find((item) => item.id === selectedId) ?? EQUIPMENT[0]
  const dialogRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (galleryIndex === null) return
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setGalleryIndex(null)
      if (event.key === 'ArrowRight') setGalleryIndex((value) => (value === null ? 0 : (value + 1) % CLINIC_GALLERY.length))
      if (event.key === 'ArrowLeft') setGalleryIndex((value) => (value === null ? 0 : (value - 1 + CLINIC_GALLERY.length) % CLINIC_GALLERY.length))
    }
    window.addEventListener('keydown', onKeyDown)
    dialogRef.current?.focus()
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [galleryIndex])

  return (
    <div className="equipment-explorer">
      <div className="equipment-feature">
        <div className="equipment-image">
          <Image
            src="/images/hero-treatment-suite.jpg"
            alt="M.A.B. Dental Clinic treatment suite"
            fill
            sizes="(max-width: 820px) 100vw, 60vw"
          />
          <div className="equipment-callout">
            <h3>{selected.name}</h3>
            <p>{selected.detail}</p>
          </div>
        </div>
        <div className="equipment-detail">
          <h2>Inside the treatment suite.</h2>
          <p>
            Select any detail below to see how the room is arranged for calm, clear, and comfortable care.
          </p>
          <div className="equipment-selector" role="tablist" aria-label="Treatment room details">
            {EQUIPMENT.map((item) => (
              <button
                type="button"
                role="tab"
                aria-selected={selectedId === item.id}
                className={'equipment-selector-button' + (selectedId === item.id ? ' active' : '')}
                key={item.id}
                onClick={() => setSelectedId(item.id)}
              >
                <strong>{item.label}</strong>
                <span>{selectedId === item.id ? 'Viewing' : 'Inspect'}</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="gallery-section">
        <div className="gallery-heading">
          <div>
            <h2>Calm spaces built for trust.</h2>
          </div>
          <Link href="/book" className="text-action">
            Message us to visit
          </Link>
        </div>
        <div className="gallery-grid">
          {CLINIC_GALLERY.map((item, index) => (
            <button
              type="button"
              className={'gallery-tile' + (index === 0 ? ' gallery-tile-lead' : '')}
              key={item.id}
              onClick={() => setGalleryIndex(index)}
            >
              <Image src={item.imageUrl} alt={item.label} fill sizes="(max-width: 700px) 100vw, 40vw" />
              <span>{item.label}</span>
              <Maximize2 size={16} />
            </button>
          ))}
        </div>
      </div>

      {galleryIndex !== null && (
        <div
          className="lightbox-backdrop"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setGalleryIndex(null)
          }}
        >
          <div className="lightbox-dialog" role="dialog" aria-modal="true" aria-label="Clinic gallery" tabIndex={-1} ref={dialogRef}>
            <button type="button" className="lightbox-close" onClick={() => setGalleryIndex(null)} aria-label="Close gallery">
              <X size={20} />
            </button>
            <div className="lightbox-image">
              <Image src={CLINIC_GALLERY[galleryIndex].imageUrl} alt={CLINIC_GALLERY[galleryIndex].label} fill sizes="90vw" />
            </div>
            <div className="lightbox-controls">
              <button
                type="button"
                onClick={() => setGalleryIndex((galleryIndex - 1 + CLINIC_GALLERY.length) % CLINIC_GALLERY.length)}
                aria-label="Previous image"
              >
                <ChevronLeft size={20} />
              </button>
              <strong>{CLINIC_GALLERY[galleryIndex].label}</strong>
              <button
                type="button"
                onClick={() => setGalleryIndex((galleryIndex + 1) % CLINIC_GALLERY.length)}
                aria-label="Next image"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
