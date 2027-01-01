'use client'

import Image from 'next/image'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import {
  CalendarDays,
  ChevronDown,
  Camera,
  Globe2,
  MapPin,
  Menu,
  MessageCircle,
  Phone,
  Search,
  Sparkles,
  X,
} from 'lucide-react'
import {
  BUSINESS,
  PUBLIC_NAV,
  SOCIAL_LINKS,
  type Branch,
  type Service,
  getDirectionsUrl,
} from '@mab/shared'
import { useSiteInteractive } from './interactive'

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className={'logo-lockup' + (light ? ' logo-lockup-light' : '')} aria-label={BUSINESS.name}>
      <span className="logo-mark" aria-hidden="true">
        <svg viewBox="0 0 52 64" role="img">
          <path
            d="M10 7c7-8 15-8 21-1 5-6 13-6 18 1 4 5 2 14-1 20-3 7-4 19-7 27-2 6-6 8-10 2l-5-14-5 14c-3 7-8 4-10-2-3-8-4-20-7-27C1 21-1 13 3 8c2-3 5-3 7-1Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
          />
          <path
            d="M17 11c5 2 10 2 15 0 4-2 8-2 12 0"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
          />
        </svg>
      </span>
      <span className="logo-words">
        <strong>M.A.B.</strong>
        <small>Dental Clinic</small>
      </span>
    </span>
  )
}

export function ExternalLinkProps() {
  return { target: '_blank' as const, rel: 'noopener noreferrer' }
}

export function SiteHeader() {
  const pathname = usePathname()
  const [open, setOpen] = useState(false)
  const { openFinder, openInquiry } = useSiteInteractive()

  useEffect(() => {
    setOpen(false)
  }, [pathname])

  return (
    <>
      <header className="site-header">
        <div className="container header-inner">
          <Link href="/" className="header-logo">
            <Logo />
          </Link>
          <nav className="desktop-nav" aria-label="Primary navigation">
            <NavLinks pathname={pathname} />
          </nav>
          <div className="header-actions">
            <button
              type="button"
              className="header-search-btn"
              onClick={openFinder}
              aria-label="Search clinic website"
            >
              <Search size={16} />
              <span>Explore</span>
            </button>
            <Link className="btn btn-primary btn-sm header-inquire" href="/book">
              <MessageCircle size={15} />
              <span>Message us</span>
            </Link>
            <button
              className="mobile-menu-toggle"
              type="button"
              aria-expanded={open}
              aria-controls="mobile-navigation"
              onClick={() => setOpen((value) => !value)}
            >
              {open ? <X size={22} /> : <Menu size={22} />}
              <span className="sr-only">{open ? 'Close menu' : 'Open menu'}</span>
            </button>
          </div>
        </div>
        {open && (
          <div id="mobile-navigation" className="mobile-nav-panel">
            <nav className="container" aria-label="Mobile navigation">
              <NavLinks pathname={pathname} mobile />
              <div className="mobile-nav-actions">
                <button type="button" className="btn btn-outline" onClick={() => { setOpen(false); openFinder() }}>
                  <Search size={16} /> Explore site
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => { setOpen(false); openInquiry({ topic: 'Book an appointment' }) }}
                >
                  <MessageCircle size={16} /> Message Facebook
                </button>
              </div>
            </nav>
          </div>
        )}
      </header>

      <div className={'mobile-action-bar' + (pathname === '/book' ? ' mobile-action-bar-hidden' : '')} aria-label="Quick actions">
        <button type="button" onClick={openFinder}>
          <Search size={17} /> Explore
        </button>
        <button type="button" className="primary-bar-action" onClick={() => openInquiry({ topic: 'Book an appointment' })}>
          <MessageCircle size={17} /> Message Facebook
        </button>
      </div>
    </>
  )
}

function NavLinks({ pathname, mobile = false }: { pathname: string; mobile?: boolean }) {
  return (
    <>
      {PUBLIC_NAV.map((item) => {
        const active = item.href === '/' ? pathname === '/' : pathname.startsWith(item.href)
        return (
          <Link
            key={item.href}
            className={(mobile ? 'mobile-nav-link ' : 'nav-link ') + (active ? 'active' : '')}
            href={item.href}
          >
            {item.label}
          </Link>
        )
      })}
    </>
  )
}

export function SiteFooter({ branches }: { branches: Branch[] }) {
  return (
    <footer className="site-footer">
      <div className="container footer-top">
        <div className="footer-brand">
          <Link href="/">
            <Logo light />
          </Link>
          <p>{BUSINESS.tagline}</p>
          <a href={SOCIAL_LINKS.facebook} {...ExternalLinkProps()} className="footer-fb-link">
            <MessageCircle size={15} /> Message us on Facebook
          </a>
        </div>
        <div className="footer-links">
          <div>
            <h3>Explore</h3>
            <Link href="/services">Services</Link>
            <Link href="/locations">Locations</Link>
            <Link href="/our-clinic">Our Clinic</Link>
            <Link href="/reviews">Reviews</Link>
          </div>
          <div>
            <h3>Visit</h3>
            <Link href="/book">Prepare FB message</Link>
            <Link href="/contact">Contact</Link>
            <Link href="/privacy">Privacy Notice</Link>
            <Link href="/terms">Terms</Link>
          </div>
          <div>
            <h3>Connect</h3>
            <a href={'mailto:' + BUSINESS.email}>{BUSINESS.email}</a>
            <a href={SOCIAL_LINKS.facebook} {...ExternalLinkProps()}>Facebook Page</a>
            <div className="footer-socials">
              <a aria-label="Facebook" href={SOCIAL_LINKS.facebook} {...ExternalLinkProps()}>
                <Globe2 size={16} />
              </a>
              <a aria-label="Instagram" href={SOCIAL_LINKS.instagram} {...ExternalLinkProps()}>
                <Camera size={16} />
              </a>
              <a aria-label="TikTok" href={SOCIAL_LINKS.tiktok} {...ExternalLinkProps()}>
                <span className="social-tiktok">♪</span>
              </a>
            </div>
          </div>
        </div>
      </div>
      <div className="container footer-branches">
        {branches.map((branch) => (
          <div key={branch.id}>
            <strong>{branch.name}</strong>
            <span>{branch.address}</span>
            <small>{branch.smartPhone} · {branch.globePhone}</small>
          </div>
        ))}
      </div>
      <div className="container footer-bottom">
        <span>© {new Date().getFullYear()} {BUSINESS.name}. All rights reserved.</span>
        <span>{BUSINESS.hours.weekdayLabel}, {BUSINESS.hours.weekday} · Sunday {BUSINESS.hours.sunday.toLowerCase()}</span>
      </div>
    </footer>
  )
}

export function CtaBand({
  title = 'Ready to plan your visit?',
  description = 'Message our Facebook page for scheduling, pricing questions, and Sunday appointments.',
  branchSlug,
}: {
  title?: string
  description?: string
  branchSlug?: string
}) {
  return (
    <section className="cta-band">
      <div className="container cta-band-inner">
        <div>
          <h2>{title}</h2>
          <p>{description}</p>
        </div>
        <div className="cta-band-actions">
          <Link href={branchSlug ? `/book?branch=${branchSlug}` : '/book'} className="btn btn-brass">
            <CalendarDays size={16} /> Prepare message
          </Link>
          <a href={SOCIAL_LINKS.facebook} {...ExternalLinkProps()} className="btn btn-ghost-light">
            <MessageCircle size={16} /> Open Facebook
          </a>
        </div>
      </div>
    </section>
  )
}

export function SectionHeading({
  title,
  description,
  align = 'left',
}: {
  title: string
  description?: string
  align?: 'left' | 'center'
}) {
  return (
    <div className={'section-heading section-heading-' + align}>
      <h2>{title}</h2>
      {description && <p>{description}</p>}
    </div>
  )
}

export function PageHero({
  title,
  description,
  image,
  imageAlt = '',
  children,
}: {
  title: string
  description: string
  image: string
  imageAlt?: string
  children?: React.ReactNode
}) {
  return (
    <section className="page-hero">
      <div className="container page-hero-grid">
        <div className="page-hero-copy">
          <h1>{title}</h1>
          <p className="hero-description">{description}</p>
          {children}
        </div>
        <div className="page-hero-image">
          <Image src={image} alt={imageAlt} fill priority sizes="(max-width: 820px) 100vw, 52vw" />
        </div>
      </div>
    </section>
  )
}

export function ServiceCard({ service, featured = false }: { service: Service; featured?: boolean }) {
  return (
    <article className={'service-card' + (featured ? ' service-card-featured' : '')}>
      <div className="service-card-image">
        <Image
          src={service.imageUrl}
          alt={service.name}
          fill
          sizes={featured ? '(max-width: 820px) 100vw, 50vw' : '(max-width: 700px) 100vw, 33vw'}
        />
      </div>
      <div className="service-card-content">
        <span className="meta-muted">{service.category}</span>
        <h3>{service.name}</h3>
        <p>{service.shortDescription}</p>
        <div className="service-card-foot">
          <Link href={`/services/${service.slug}`} className="text-action">
            Learn more
          </Link>
          <span className="meta-muted">{service.defaultDurationMinutes} min</span>
        </div>
      </div>
    </article>
  )
}

export function BranchCard({ branch }: { branch: Branch }) {
  return (
    <article className="branch-card">
      <div className="branch-card-image">
        <Image src={branch.imageUrl} alt={`${branch.name} at M.A.B. Dental Clinic`} fill sizes="(max-width: 820px) 100vw, 50vw" />
      </div>
      <div className="branch-card-content">
        <div className="branch-card-heading">
          <h3>{branch.name}</h3>
          {branch.isGoogleBusinessVerified && <span className="verified-tag">Google verified</span>}
        </div>
        <p className="branch-address">
          <MapPin size={16} />
          <span>{branch.address}</span>
        </p>
        <p className="branch-plus">{branch.plusCode}</p>
        <div className="branch-contact-row">
          <a href={'tel:' + branch.smartPhone.replace(/\s/g, '')}>
            <Phone size={14} /> {branch.smartPhone}
          </a>
          <a href={'tel:' + branch.globePhone.replace(/\s/g, '')}>
            <Phone size={14} /> {branch.globePhone}
          </a>
        </div>
        <div className="branch-actions">
          <Link href={`/locations/${branch.slug}`} className="btn btn-outline btn-sm">
            Branch details
          </Link>
          <Link href={`/book?branch=${branch.slug}`} className="btn btn-primary btn-sm">
            Message branch
          </Link>
        </div>
        <div className="branch-secondary-links">
          <a href={getDirectionsUrl(branch)} {...ExternalLinkProps()}>
            <MapPin size={14} /> Google Maps
          </a>
          {branch.isGoogleBusinessVerified && branch.googleReviewUrl && (
            <a href={branch.googleReviewUrl} {...ExternalLinkProps()}>
              <Sparkles size={14} /> Leave a review
            </a>
          )}
        </div>
      </div>
    </article>
  )
}

export function FaqAccordion({ items }: { items: { question: string; answer: string }[] }) {
  const [open, setOpen] = useState<number | null>(0)
  return (
    <div className="faq-list">
      {items.map((item, index) => (
        <div className={'faq-item' + (open === index ? ' open' : '')} key={item.question}>
          <button
            type="button"
            aria-expanded={open === index}
            onClick={() => setOpen(open === index ? null : index)}
          >
            <span>{item.question}</span>
            <ChevronDown size={18} />
          </button>
          {open === index && (
            <div className="faq-answer">
              <p>{item.answer}</p>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

export function EmptyReviews() {
  return (
    <div className="empty-reviews">
      <div className="empty-icon">
        <MessageCircle size={26} />
      </div>
      <div>
        <h3>Verified reviews will appear here.</h3>
        <p>
          We keep this space factual until published patient reviews are ready. You can read or share feedback through the Valley 1 Google review page.
        </p>
      </div>
    </div>
  )
}

export function ContactCard({
  icon,
  title,
  children,
  action,
}: {
  icon: React.ReactNode
  title: string
  children: React.ReactNode
  action?: React.ReactNode
}) {
  return (
    <article className="contact-card">
      <div className="contact-card-icon">{icon}</div>
      <h3>{title}</h3>
      <div className="contact-card-copy">{children}</div>
      {action}
    </article>
  )
}

export { Image, Link }
