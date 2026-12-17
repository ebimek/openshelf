import { useCallback, useEffect, useRef, useState } from 'react'
import { isAuthError } from './errors'
import { db } from './supabase'

export function useQuery<T>(fn: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [loading, setLoading] = useState(true)

  const fnRef = useRef(fn)
  const requestId = useRef(0)
  const mounted = useRef(false)

  fnRef.current = fn

  const run = useCallback(async () => {
    const currentRequest = ++requestId.current

    setLoading(true)
    setError(null)

    try {
      const result = await fnRef.current()

      if (mounted.current && requestId.current === currentRequest) {
        setData(result)
      }
    } catch (e) {
      if (mounted.current && requestId.current === currentRequest) {
        setError(e)

        if (isAuthError(e)) {
          await db().auth.signOut().catch(() => {})
        }
      }
    } finally {
      if (mounted.current && requestId.current === currentRequest) {
        setLoading(false)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => {
    mounted.current = true
    run()

    return () => {
      mounted.current = false
      requestId.current++
    }
  }, [run])

  return { data, error, loading, reload: run }
}

/** Unwraps a Supabase response, throwing its error. */
export function must<T>(res: { data: T | null; error: unknown }): T {
  if (res.error) throw res.error
  return res.data as T
}
