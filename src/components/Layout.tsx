import { useState } from 'react'
import { NavLink, Outlet } from 'react-router-dom'
import { BarChart3, BookOpen, LayoutDashboard, LogOut, Menu, Repeat, Users, X } from 'lucide-react'
import { useAuth } from '../lib/auth'

export function Logo({ light }: { light?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <img src="/favicon.svg" alt="" className="size-8" />
      <span className={`font-display text-xl font-semibold tracking-tight ${light ? 'text-white' : ''}`}>OpenShelf</span>
    </div>
  )
}

export function Layout() {
  const { session, role, isStaff, signOut } = useAuth()
  const [open, setOpen] = useState(false)
  const nav = [
  {
    to: '/',
    label: isStaff ? 'Overview' : 'My Dashboard',
    icon: LayoutDashboard,
    show: true,
  },
  {
    to: '/catalog',
    label: isStaff ? 'Book Catalog' : 'Browse Books',
    icon: BookOpen,
    show: true,
  },
  {
    to: '/readers',
    label: 'Readers',
    icon: Users,
    show: isStaff,
  },
  {
    to: '/loans',
    label: isStaff ? 'Loans' : 'My Books',
    icon: Repeat,
    show: true,
  },
  {
    to: '/reports',
    label: 'Reports',
    icon: BarChart3,
    show: isStaff,
  },
].filter((n) => n.show)

  const sidebar = (
    <div className="flex h-full flex-col bg-shelf px-4 py-5 text-white">
      <div className="flex items-center justify-between px-2"><Logo light />
        <button className="rounded-md p-1 hover:bg-white/10 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X className="size-5" /></button>
      </div>
      <nav className="mt-8 flex flex-1 flex-col gap-1" aria-label="Main">
        {nav.map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} onClick={() => setOpen(false)}
            className={({ isActive }) => `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-white/15 text-white' : 'text-white/70 hover:bg-white/10 hover:text-white'}`}>
            <Icon className="size-[18px]" />{label}
          </NavLink>
        ))}
      </nav>
      <div className="rounded-xl bg-white/10 p-3">
        <p className="truncate text-sm font-medium" title={session?.user.email}>{session?.user.email}</p>
        <p className="mt-0.5 text-xs capitalize text-brass">{role ?? 'member'}</p>
        <button onClick={signOut} className="mt-3 flex w-full items-center justify-center gap-2 rounded-lg bg-white/10 py-2 text-sm hover:bg-white/20"><LogOut className="size-4" />Sign out</button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-full">
      <aside className="fixed inset-y-0 left-0 hidden w-64 lg:block">{sidebar}</aside>
      {open && <div className="fade-in fixed inset-0 z-40 bg-ink/40 lg:hidden" onClick={() => setOpen(false)} />}
      <aside className={`fixed inset-y-0 left-0 z-50 w-72 transition-transform lg:hidden ${open ? 'translate-x-0' : '-translate-x-full'}`} aria-hidden={!open}>{sidebar}</aside>
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        <header className="sticky top-0 z-30 flex items-center gap-3 border-b border-line bg-paper/90 px-4 py-3 backdrop-blur lg:hidden">
          <button className="rounded-md p-1.5 hover:bg-ink/5" onClick={() => setOpen(true)} aria-label="Open menu"><Menu className="size-5" /></button>
          <Logo />
        </header>
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-10 lg:py-10"><Outlet /></main>
      </div>
    </div>
  )
}
