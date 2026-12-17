import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import {
  BarChart3,
  BookOpen,
  LayoutDashboard,
  LogOut,
  Menu,
  Repeat,
  Users,
  X,
} from 'lucide-react'
import { useAuth } from '../lib/auth'

export function Logo({ light }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <div className="flex size-9 items-center justify-center rounded-xl bg-brass/15">
        <img src="/favicon.svg" alt="" className="size-7" />
      </div>
      <span
        className={`font-display text-xl font-semibold tracking-tight ${
          light ? 'text-white' : 'text-ink'
        }`}
      >
        OpenShelf
      </span>
    </div>
  )
}

export function Layout() {
  const { session, role, isStaff, signOut } = useAuth()
  const [open, setOpen] = useState(false)

  const nav = [
    { to: '/', label: 'Overview', icon: LayoutDashboard, show: true },
    { to: '/catalog', label: 'Book Catalog', icon: BookOpen, show: true },
    { to: '/readers', label: 'Readers', icon: Users, show: isStaff },
    { to: '/loans', label: isStaff ? 'Loans' : 'My loans', icon: Repeat, show: true },
    { to: '/reports', label: 'Reports', icon: BarChart3, show: isStaff },
  ].filter((item) => item.show)

  const sidebar = (
    <div className="flex h-full flex-col bg-shelf px-4 py-6 text-white">
      <div className="flex items-center justify-between px-2">
        <Logo light />
        <button
          type="button"
          className="rounded-lg p-2 text-white/70 transition hover:bg-white/10 hover:text-white lg:hidden"
          onClick={() => setOpen(false)}
          aria-label="Close navigation menu"
        >
          <X className="size-5" />
        </button>
      </div>

      <div className="mb-3 mt-10 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">
        Workspace
      </div>

      <nav className="flex flex-1 flex-col gap-1" aria-label="Main navigation">
        {nav.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `group flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-white/15 text-white shadow-sm'
                  : 'text-white/65 hover:bg-white/10 hover:text-white'
              }`
            }
          >
            <Icon className="size-[18px] shrink-0 transition-transform group-hover:scale-105" />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>

      <div className="mt-8 rounded-xl border border-white/10 bg-white/[0.07] p-3.5">
        <div className="mb-3 flex items-center gap-2">
          <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brass/20 text-xs font-semibold text-brass">
            {(session?.user.email?.[0] ?? 'U').toUpperCase()}
          </div>
          <div className="min-w-0">
            <p
              className="truncate text-xs font-medium text-white"
              title={session?.user.email}
            >
              {session?.user.email}
            </p>
            <p className="mt-0.5 text-[11px] capitalize text-white/50">
              {role ?? 'member'}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={signOut}
          className="flex w-full items-center justify-center gap-2 rounded-lg border border-white/10 bg-white/[0.06] py-2.5 text-xs font-medium text-white/75 transition hover:border-white/20 hover:bg-white/15 hover:text-white"
        >
          <LogOut className="size-4" />
          Sign out
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-full">
      <aside className="fixed inset-y-0 left-0 hidden w-64 lg:block">
        {sidebar}
      </aside>

      {open && (
        <>
          <button
            type="button"
            className="fade-in fixed inset-0 z-40 cursor-default bg-ink/45 backdrop-blur-[2px] lg:hidden"
            onClick={() => setOpen(false)}
            aria-label="Close navigation menu"
          />
          <aside
            className="fixed inset-y-0 left-0 z-50 w-72 shadow-2xl transition-transform lg:hidden"
            aria-label="Mobile navigation"
          >
            {sidebar}
          </aside>
        </>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line/80 bg-paper/90 px-4 py-3 backdrop-blur-md lg:hidden">
          <button
            type="button"
            className="rounded-lg p-2 text-ink transition hover:bg-ink/5"
            onClick={() => setOpen(true)}
            aria-label="Open navigation menu"
            aria-expanded={open}
          >
            <Menu className="size-5" />
          </button>
          <Logo />
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
          <Outlet />
        </main>
      </div>
    </div>
  )
}
