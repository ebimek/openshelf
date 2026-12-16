type PgLike = { code?: string; message?: string; details?: string; hint?: string; status?: number; name?: string }

const CONSTRAINT_MESSAGES: Record<string, string> = {
  readers_email_nonempty: 'Reader email cannot be empty.',
  books_publication_year_check: 'Publication year is outside the allowed range.',
  books_total_copies_check: 'Total copies must be a valid, non-negative number.',
  loan_return_consistency: 'Loan status and return date are inconsistent.',
}

export function isAuthError(err: unknown): boolean {
  const e = err as PgLike
  return (
    e?.code === 'PGRST301' || e?.code === 'PGRST303' || e?.status === 401 ||
    /jwt expired|invalid jwt|refresh token/i.test(e?.message ?? '')
  )
}

/** Turns Supabase / Postgres errors into messages fit for library staff. */
export function describeError(err: unknown): string {
  if (!err) return 'Something went wrong.'
  if (typeof err === 'string') return err
  const e = err as PgLike
  const msg = e.message ?? ''
  if (isAuthError(err)) return 'Your session has expired. Please sign in again.'
  for (const [name, text] of Object.entries(CONSTRAINT_MESSAGES)) {
    if (msg.includes(name) || e.details?.includes(name)) return text
  }
  switch (e.code) {
    case 'PGRST200':
      return `Schema mismatch: an expected foreign-key relationship was not found. ${msg}`
    case 'PGRST201':
      return `Schema mismatch: more than one relationship links these tables, so the embedded query is ambiguous. ${msg}`
    case 'PGRST204':
    case '42703':
      return `Schema mismatch: a column was not found. ${msg}`
    case '42P01':
    case 'PGRST205':
      return `Schema mismatch: a table was not found. ${msg}`
    case '42501':
      return 'You do not have permission to perform this action.'
    case '23505':
      return `A record with these details already exists.${e.details ? ` ${e.details}` : ''}`
    case '23503':
      return 'This record is linked to other records (for example loans) and cannot be changed or removed.'
    case '23502':
      return `A required field is missing. ${msg}`
    case '23514':
      return `A value is not allowed by the database rules. ${msg}`
    case '22P02':
    case '22007':
    case '22008':
      return `A value has an invalid format. ${msg}`
    case 'P0001':
      return msg || 'The database rejected this action.'
  }
  if (/failed to fetch|network/i.test(msg)) return 'Network error — check your connection and try again.'
  return msg || 'Something went wrong.'
}
