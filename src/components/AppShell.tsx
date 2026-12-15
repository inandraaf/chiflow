'use client'

import * as React from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { signOut, useSession } from 'next-auth/react'
import {
  LayoutDashboard,
  Wallet,
  ArrowLeftRight,
  Tags,
  Gauge,
  CalendarClock,
  ReceiptText,
  Banknote,
  Menu,
  X,
  LogOut,
  ChevronDown,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { initials } from '@/lib/format'
import { Logo } from '@/components/Logo'
import { ThemeToggle } from '@/components/ThemeToggle'

const NAV = [
  {
    group: 'Ringkasan',
    items: [{ href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    group: 'Keuangan',
    items: [
      { href: '/dashboard/accounts', label: 'Akun', icon: Wallet },
      { href: '/dashboard/transactions', label: 'Transaksi', icon: ArrowLeftRight },
      { href: '/dashboard/categories', label: 'Kategori', icon: Tags },
      { href: '/dashboard/salary', label: 'Gaji', icon: Banknote },
    ],
  },
  {
    group: 'Perencanaan',
    items: [
      { href: '/dashboard/runway', label: 'Runway', icon: Gauge },
      { href: '/dashboard/recurring-bills', label: 'Tagihan Berulang', icon: CalendarClock },
      { href: '/dashboard/bill-payments', label: 'Pembayaran', icon: ReceiptText },
    ],
  },
]

function isActive(pathname: string, href: string) {
  if (href === '/dashboard') return pathname === '/dashboard'
  return pathname === href || pathname.startsWith(href + '/')
}

function Brand({ compact = false }: { compact?: boolean }) {
  // Sidebar selalu gelap (bg-rail), jadi logo selalu putih (theme="dark")
  return (
    <Link
      href="/dashboard"
      aria-label="Chiflow — Dashboard"
      className="flex items-center rounded-[8px] outline-none focus-visible:ring-2 focus-visible:ring-brand-line/60"
    >
      {compact ? (
        <Logo variant="default" height={30} theme="dark" />
      ) : (
        <Logo variant="horizontal" height={26} theme="dark" />
      )}
    </Link>
  )
}

function NavList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname()
  return (
    <nav className="flex flex-1 flex-col gap-5 overflow-y-auto px-3 py-4">
      {NAV.map((section) => (
        <div key={section.group}>
          <p className="px-2.5 pb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.09em] text-rail-ink-2/70">
            {section.group}
          </p>
          <ul className="flex flex-col gap-0.5">
            {section.items.map((item) => {
              const active = isActive(pathname, item.href)
              const Icon = item.icon
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={onNavigate}
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'group flex items-center gap-2.5 rounded-[8px] px-2.5 py-2 text-[13.5px] font-medium transition-colors',
                      active
                        ? 'bg-rail-2 text-white'
                        : 'text-rail-ink-2 hover:bg-rail-2/60 hover:text-rail-ink'
                    )}
                  >
                    <Icon
                      className={cn(
                        'size-[17px] shrink-0',
                        active ? 'text-brand-line' : 'text-rail-ink-2 group-hover:text-rail-ink'
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                    {active && (
                      <span className="ml-auto size-1.5 rounded-full bg-brand-line" />
                    )}
                  </Link>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
    </nav>
  )
}

function UserCard() {
  const { data: session, status } = useSession()
  const [open, setOpen] = React.useState(false)
  const user = session?.user
  const ref = React.useRef<HTMLDivElement>(null)

  React.useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [])

  if (status === 'loading') {
    return (
      <div className="border-t border-rail-line p-3">
        <div className="flex items-center gap-2.5 px-1.5 py-1.5" aria-hidden>
          <span className="size-8 shrink-0 animate-pulse rounded-full bg-rail-2" />
          <span className="min-w-0 flex-1 space-y-1.5">
            <span className="block h-2.5 w-24 animate-pulse rounded-full bg-rail-2" />
            <span className="block h-2 w-32 animate-pulse rounded-full bg-rail-2/70" />
          </span>
        </div>
        <span className="sr-only">Memuat data pengguna…</span>
      </div>
    )
  }

  return (
    <div ref={ref} className="relative border-t border-rail-line p-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center gap-2.5 rounded-[8px] px-1.5 py-1.5 text-left transition-colors hover:bg-rail-2/60"
      >
        <span className="grid size-8 shrink-0 place-items-center rounded-full bg-rail-2 text-[11.5px] font-semibold text-rail-ink">
          {initials(user?.name, user?.email)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13px] font-medium text-rail-ink">
            {user?.name || 'Pengguna'}
          </span>
          <span className="block truncate text-[11.5px] text-rail-ink-2">
            {user?.email}
          </span>
        </span>
        <ChevronDown
          className={cn(
            'size-4 shrink-0 text-rail-ink-2 transition-transform',
            open && 'rotate-180'
          )}
        />
      </button>

      {open && (
        <div className="absolute bottom-[calc(100%-4px)] left-3 right-3 z-20 overflow-hidden rounded-[10px] border border-rail-line bg-rail-2 p-1 shadow-[var(--shadow-pop)] animate-fade-up">
          <ThemeToggle className="mb-2" />
          <button
            type="button"
            onClick={() =>
              signOut({ callbackUrl: `${window.location.origin}/auth/login` })
            }
            className="flex w-full items-center gap-2 rounded-[7px] px-2.5 py-2 text-[13px] font-medium text-rail-ink-2 transition-colors hover:bg-rail hover:text-rail-ink"
          >
            <LogOut className="size-4" />
            Keluar
          </button>
        </div>
      )}
    </div>
  )
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = React.useState(false)
  const pathname = usePathname()

  React.useEffect(() => {
    setMobileOpen(false)
  }, [pathname])

  return (
    <div className="min-h-screen bg-canvas">
      {/* Desktop rail */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[248px] flex-col bg-rail lg:flex">
        <div className="flex h-14 items-center px-4">
          <Brand />
        </div>
        <NavList />
        <UserCard />
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-ink/50 backdrop-blur-[2px]"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute inset-y-0 left-0 flex w-[264px] flex-col bg-rail shadow-[var(--shadow-pop)] animate-fade-up">
            <div className="flex h-20 items-center justify-between px-4">
              <Link
                href="/dashboard"
                aria-label="Chiflow — Dashboard"
                className="flex items-center rounded-[8px] outline-none focus-visible:ring-2 focus-visible:ring-brand-line/60"
              >
                <Logo variant="horizontal" height={30} theme="dark" />
              </Link>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="grid size-8 place-items-center rounded-md text-rail-ink-2 hover:bg-rail-2 hover:text-rail-ink"
                aria-label="Tutup menu"
              >
                <X className="size-4.5" />
              </button>
            </div>
            <NavList onNavigate={() => setMobileOpen(false)} />
            <UserCard />
          </aside>
        </div>
      )}

      <div className="lg:pl-[248px]">
        {/* Mobile topbar */}
        <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-surface/90 px-4 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="grid size-9 place-items-center rounded-[8px] border border-line text-ink-2 hover:bg-surface-2"
            aria-label="Buka menu"
          >
            <Menu className="size-4.5" />
          </button>
          <Brand compact />
        </header>

        <main className="mx-auto w-full max-w-[1180px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  )
}
