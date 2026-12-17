import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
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
 * Roles are verified through database RPCs.
 * Client-side role information controls the UI only.
 * RLS and database RPCs remain responsible for enforcing permissions.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [role, setRole] = useState<string | null>(null)
  const [staff, setStaff] = useState(false)
  const [roleError, setRoleError] = useState<string | null>(null)

  useEffect(() => {
    let mounted = true

    const { data: subscription } = db().auth.onAuthStateChange(
      (_event, nextSession) => {
        if (!mounted) return

        setSession(nextSession)
        resetSpec()

        if (!nextSession) {
          setRole(null)
          setStaff(false)
          setRoleError(null)
          setLoading(false)
        }
      },
    )

    db().auth.getSession().then(({ data, error }) => {
      if (!mounted) return

      if (error) {
        setRoleError(error.message)
        setSession(null)
        setLoading(false)
        return
      }

      setSession(data.session)

      if (!data.session) {
        setRole(null)
        setStaff(false)
        setRoleError(null)
        setLoading(false)
      }
    }).catch((error: unknown) => {
      if (!mounted) return

      setRoleError(
        error instanceof Error
          ? error.message
          : 'Unable to restore your session.',
      )
      setLoading(false)
    })

    return () => {
      mounted = false
      subscription.subscription.unsubscribe()
    }
  }, [])

  const userId = session?.user.id

  useEffect(() => {
    if (!userId) return

    let cancelled = false

    setLoading(true)
    setRole(null)
    setStaff(false)
    setRoleError(null)

    async function loadRole() {
      try {
        const [roleRes, staffRes] = await Promise.all([
          db().rpc('current_app_role'),
          db().rpc('is_staff'),
        ])

        if (cancelled) return

        if (roleRes.error || staffRes.error) {
          setRole(null)
          setStaff(false)
          setRoleError(
            roleRes.error?.message ??
              staffRes.error?.message ??
              'Unable to verify account permissions.',
          )
          return
        }

        const currentRole =
          typeof roleRes.data === 'string'
            ? roleRes.data
            : null

        setRole(currentRole)

        setStaff(
          staffRes.data === true ||
            (currentRole !== null &&
              (STAFF_ROLES as readonly string[]).includes(currentRole)),
        )
      } catch (error) {
        if (cancelled) return

        setRole(null)
        setStaff(false)
        setRoleError(
          error instanceof Error
            ? error.message
            : 'Unable to verify account permissions.',
        )
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    void loadRole()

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
      const { error } = await db().auth.signInWithPassword({
        email,
        password,
      })

      if (error) throw error
    },

    signOut: async () => {
      const { error } = await db().auth.signOut()

      if (error) throw error
    },
  }

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error('useAuth must be used inside AuthProvider')
  }

  return context
}
