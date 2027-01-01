'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { createContext, useContext, useEffect, useState } from 'react'
import {
  Activity,
  ArrowRight,
  BarChart3,
  BriefcaseBusiness,
  CalendarDays,
  ChevronRight,
  ClipboardList,
  CreditCard,
  DoorOpen,
  HeartPulse,
  LayoutDashboard,
  Menu,
  Package,
  Settings,
  ShieldCheck,
  Stethoscope,
  UsersRound,
  X,
} from 'lucide-react'
import { BUSINESS, type Role } from '@mab/shared'
import { requestJson, statusLabel, type SessionProfile } from './ui'

type NavItem = {
  href: string
  label: string
  icon: typeof LayoutDashboard
  roles: Role[]
}

const navItems: NavItem[] = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'RECEPTIONIST', 'DENTIST'] },
  { href: '/appointments', label: 'Appointments', icon: ClipboardList, roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'RECEPTIONIST', 'DENTIST'] },
  { href: '/calendar', label: 'Calendar', icon: CalendarDays, roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'RECEPTIONIST', 'DENTIST'] },
  { href: '/patients', label: 'Patients', icon: UsersRound, roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'RECEPTIONIST', 'DENTIST', 'CASHIER'] },
  { href: '/services', label: 'Services', icon: Stethoscope, roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'RECEPTIONIST', 'DENTIST', 'CASHIER', 'INVENTORY_STAFF'] },
  { href: '/branches', label: 'Branches', icon: HeartPulse, roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'RECEPTIONIST', 'DENTIST', 'CASHIER', 'INVENTORY_STAFF'] },
  { href: '/billing', label: 'Billing', icon: CreditCard, roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'CASHIER'] },
  { href: '/inventory', label: 'Inventory', icon: Package, roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'INVENTORY_STAFF'] },
  { href: '/reports', label: 'Reports', icon: BarChart3, roles: ['SUPER_ADMIN', 'BRANCH_MANAGER'] },
  { href: '/staff', label: 'Staff', icon: BriefcaseBusiness, roles: ['SUPER_ADMIN'] },
  { href: '/settings', label: 'Settings', icon: Settings, roles: ['SUPER_ADMIN', 'BRANCH_MANAGER', 'RECEPTIONIST', 'DENTIST', 'CASHIER', 'INVENTORY_STAFF'] },
]

const AdminSessionContext = createContext<{ profile: SessionProfile | null; dataMode: 'supabase' | 'local' }>({
  profile: null,
  dataMode: 'local',
})

export function useAdminSession() {
  return useContext(AdminSessionContext)
}

export function LoginScreen() {
  const router = useRouter()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    setError('')
    setLoading(true)
    try {
      await requestJson('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      })
      router.replace('/dashboard')
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to sign in.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="login-page">
      <div className="login-panel">
        <div className="admin-logo">
          <span className="admin-logo-mark">M.A.B.</span>
          <span>Dental Clinic</span>
        </div>
        <h1>Welcome back.</h1>
        <p className="login-lede">
          Sign in to manage Facebook-confirmed appointments, patients, billing, and branch stock.
        </p>
        <form onSubmit={submit} className="login-form">
          <label>
            <span>Email</span>
            <input
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </label>
          <label>
            <span>Password</span>
            <div className="password-control">
              <input
                aria-label="Password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
              />
              <button
                type="button"
                aria-label={showPassword ? 'Hide' : 'Show'}
                aria-pressed={showPassword}
                onClick={() => setShowPassword(!showPassword)}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </label>
          {error && <div className="admin-error" role="alert">{error}</div>}
          <button className="admin-button admin-button-primary admin-button-wide" type="submit" disabled={loading}>
            {loading ? 'Signing in…' : 'Sign in'} <ArrowRight size={17} />
          </button>
        </form>
        <p className="login-footnote">
          <ShieldCheck size={15} /> Authorized clinic staff only. No public signup.
        </p>
      </div>
      <div className="login-aside">
        <div className="login-aside-art">
          <HeartPulse size={42} />
          <span>
            Clear operations.
            <br />
            Thoughtful care.
          </span>
        </div>
        <p>{BUSINESS.tagline}</p>
      </div>
    </main>
  )
}

function pageTitle(pathname: string) {
  if (pathname.startsWith('/appointments/')) return 'Appointment detail'
  if (pathname.startsWith('/patients/')) return 'Patient detail'
  const match = navItems.find((item) => pathname === item.href || pathname.startsWith(item.href + '/'))
  return match?.label || 'Dashboard'
}

export function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const router = useRouter()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [profile, setProfile] = useState<SessionProfile | null>(null)
  const [dataMode, setDataMode] = useState<'supabase' | 'local'>('local')
  const [checking, setChecking] = useState(true)

  useEffect(() => {
    setCollapsed(localStorage.getItem('mab-nav-collapsed') === 'true')
  }, [])

  function toggleNavigation() {
    setCollapsed((value) => {
      localStorage.setItem('mab-nav-collapsed', String(!value))
      return !value
    })
  }

  useEffect(() => {
    requestJson<{ profile: SessionProfile; dataMode?: 'supabase' | 'local' }>('/api/auth/session')
      .then((body) => {
        setProfile(body.profile)
        if (body.dataMode) setDataMode(body.dataMode)
      })
      .catch(() => router.replace('/login'))
      .finally(() => setChecking(false))
  }, [router])

  useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.replace('/login')
  }

  if (checking || !profile) {
    return (
      <div className="admin-loading">
        <div className="loading-mark">M.A.B.</div>
        <span>Loading clinic workspace…</span>
      </div>
    )
  }

  const visibleNav = navItems.filter((item) => item.roles.includes(profile.role))

  return (
    <AdminSessionContext.Provider value={{ profile, dataMode }}>
      <div className={'admin-shell' + (collapsed ? ' nav-collapsed' : '')}>
        <aside className={'admin-sidebar' + (mobileOpen ? ' open' : '')}>
          <div className="sidebar-brand">
            <div className="admin-logo">
              <span className="admin-logo-mark">M.A.B.</span>
              <span>Dental Clinic</span>
            </div>
            <button className="sidebar-close" type="button" onClick={() => setMobileOpen(false)} aria-label="Close navigation">
              <X size={19} />
            </button>
          </div>
          <button
            className="nav-collapse"
            type="button"
            onClick={toggleNavigation}
            aria-label={collapsed ? 'Expand navigation' : 'Minimize navigation'}
            aria-expanded={!collapsed}
          >
            <Menu size={18} />
            <span>Minimize menu</span>
          </button>
          <p className="sidebar-label">OPERATIONS</p>
          <nav>
            {visibleNav.map((item) => {
              const Icon = item.icon
              const active = pathname === item.href || pathname.startsWith(item.href + '/')
              return (
                <Link
                  href={item.href}
                  key={item.href}
                  title={item.label}
                  aria-label={item.label}
                  className={'sidebar-link' + (active ? ' active' : '')}
                >
                  <Icon size={17} />
                  <span>{item.label}</span>
                  {active && <ChevronRight size={14} />}
                </Link>
              )
            })}
          </nav>
          <div className="sidebar-bottom">
            <span className="sidebar-status">
              <Activity size={14} />
              {dataMode === 'supabase' ? 'Supabase connected' : 'Local file store'}
            </span>
            <button className="sidebar-logout" type="button" onClick={logout}>
              <DoorOpen size={16} /> Sign out
            </button>
          </div>
        </aside>

        <div className="admin-main">
          <header className="admin-topbar">
            <button className="sidebar-open" type="button" onClick={() => setMobileOpen(true)} aria-label="Open navigation">
              <Menu size={22} />
            </button>
            <div className="topbar-title-group">
              <span className="topbar-kicker">M.A.B. Dental Clinic</span>
              <strong>{pageTitle(pathname)}</strong>
            </div>
            <div className="topbar-profile">
              <span>
                <strong>{profile.email}</strong>
                <small>{statusLabel(profile.role)}</small>
              </span>
            </div>
          </header>
          <div className="admin-content">{children}</div>
        </div>

        <nav className="admin-mobile-nav" aria-label="Mobile primary navigation">
          {visibleNav.slice(0, 4).map((item) => {
            const Icon = item.icon
            const active = pathname === item.href || pathname.startsWith(item.href + '/')
            return (
              <Link
                href={item.href}
                key={item.href}
                className={'admin-mobile-nav-link' + (active ? ' active' : '')}
                aria-current={active ? 'page' : undefined}
              >
                <Icon size={18} />
                <span>{item.label}</span>
              </Link>
            )
          })}
          <button className="admin-mobile-nav-link" type="button" onClick={() => setMobileOpen(true)}>
            <Menu size={18} />
            <span>More</span>
          </button>
        </nav>

        {mobileOpen && (
          <button className="sidebar-scrim" aria-label="Close navigation" type="button" onClick={() => setMobileOpen(false)} />
        )}
      </div>
    </AdminSessionContext.Provider>
  )
}
