import { createClient, type SupabaseClient } from '@supabase/supabase-js'

// Public configuration only. The service-role key must never be used in the browser.
export const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

export const isConfigured = Boolean(SUPABASE_URL && SUPABASE_KEY)

export const supabase: SupabaseClient | null = isConfigured
  ? createClient(SUPABASE_URL!, SUPABASE_KEY!, {
      auth: { persistSession: true, autoRefreshToken: true },
    })
  : null

export function db(): SupabaseClient {
  if (!supabase) throw new Error('Supabase is not configured.')
  return supabase
}

export const publishableKey = SUPABASE_KEY
