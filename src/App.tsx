import type { ReactNode } from 'react'
import { Navigate, Route, Routes } from 'react-router-dom'
import { isConfigured } from './lib/supabase'
import { AuthProvider, useAuth } from './lib/auth'
import { ToastProvider } from './lib/toast'
import { Layout } from './components/Layout'
import { Spinner, EmptyState } from './components/ui'
import { Setup } from './pages/Setup'
import { Login } from './pages/Login'
import { Overview } from './pages/Overview'
import { Catalog } from './pages/Catalog'
import { BookDetail } from './pages/BookDetail'
import { Readers } from './pages/Readers'
import { ReaderDetail } from './pages/ReaderDetail'
import { Loans } from './pages/Loans'
import { Reports } from './pages/Reports'
import { ShieldAlert } from 'lucide-react'

function StaffOnly({ children }: { children: ReactNode }) {
  const { isStaff } = useAuth()
  if (!isStaff) return <EmptyState icon={<ShieldAlert className="size-6" />} title="Staff access required" body="This section is available to librarians and administrators." />
  return <>{children}</>
}

function Gate() {
  const { session, loading } = useAuth()
  if (loading) return <div className="grid h-full place-items-center"><Spinner label="Opening OpenShelf…" /></div>
  if (!session) return <Login />
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Overview />} />
        <Route path="catalog" element={<Catalog />} />
        <Route path="catalog/:id" element={<BookDetail />} />
        <Route path="readers" element={<StaffOnly><Readers /></StaffOnly>} />
        <Route path="readers/:id" element={<StaffOnly><ReaderDetail /></StaffOnly>} />
        <Route path="loans" element={<Loans />} />
        <Route path="reports" element={<StaffOnly><Reports /></StaffOnly>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}

export default function App() {
  if (!isConfigured) return <Setup />
  return (
    <ToastProvider>
      <AuthProvider>
        <Gate />
      </AuthProvider>
    </ToastProvider>
  )
}
