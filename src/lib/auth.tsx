import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { db } from './supabase'
import { resetSpec } from './introspect'
import { STAFF_ROLES } from './schema'

type AuthState = {
  session: Session | null
  loading: boolean
  role: string | null
  isStaff: boolean
  isAdmin: boolean
  roleError: string | null
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

/**
 * The role comes from the database (rpc current_app_role / is_staff), never from client input.
 * The UI only uses it to show or hide controls; RLS and the RPC functions enforce access.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [role, setRole] = useState<string | null>(null)
  const [staff, setStaff] = useState(false)
  const [roleError, setRoleError] = useState<string | null>(null)

  useEffect(() => {
    db().auth.getSession().then(({ data }) => {
      setSession(data.session)
      if (!data.session) setLoading(false)
    })
    const { data: sub } = db().auth.onAuthStateChange((_event, s) => {
      setSession(s)
      resetSpec()
      if (!s) {
        setRole(null)
        setStaff(false)
        setLoading(false)
      }
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  const userId = session?.user.id
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    setLoading(true)
    ;(async () => {
      // Role is read only through the confirmed helper functions; no profiles columns are assumed.
      const [roleRes, staffRes] = await Promise.all([db().rpc('current_app_role'), db().rpc('is_staff')])
      if (cancelled) return
      const r = typeof roleRes.data === 'string' ? roleRes.data : null
      setRole(r)
      setStaff(staffRes.data === true || (r !== null && (STAFF_ROLES as readonly string[]).includes(r)))
      setRoleError(roleRes.error && staffRes.error ? roleRes.error.message : null)
      setLoading(false)
    })()
    return () => {
      cancelled = true
    }
  }, [userId])

  const value: AuthState = {
    session,
    loading,
    role,
    isStaff: staff,
    isAdmin: role === 'admin',
    roleError,
    signIn: async (email, password) => {
      const { error } = await db().auth.signInWithPassword({ email, password })
      if (error) throw error
    },
    signOut: async () => {
      await db().auth.signOut()
    },
  }
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
