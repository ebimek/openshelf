/**
 * Schema knowledge for OpenShelf.
 *
 * CONFIRMED by the database owner (safe to hard-code):
 *   books.total_copies, books.publication_year (check constraints)
 *   readers.email (readers_email_nonempty), readers.profile_id
 *   loans.status ('active' | 'returned'), loans.returned_at, loans.returned_to, loans.checked_out_by
 *   rpc checkout_book(p_book_id uuid, p_reader_id uuid, p_due_at date)
 *   rpc return_book(p_loan_id uuid)
 *   rpc current_app_role(), rpc is_staff(); staff = 'admin' | 'librarian'
 *
 * Everything else (title, author, due date column, ...) is NOT hard-coded. It is resolved at
 * runtime from the real rows returned by Supabase, using the candidate lists below. If none of
 * the candidates exist, the UI falls back to showing the raw columns that do exist.
 */
export type Row = Record<string, unknown>

export const STAFF_ROLES = ['admin', 'librarian'] as const
export const LOAN_ACTIVE = 'active'
export const LOAN_RETURNED = 'returned'

export const COL = {
  books: { totalCopies: 'total_copies', publicationYear: 'publication_year' },
  readers: { email: 'email', profileId: 'profile_id' },
  loans: { status: 'status', returnedAt: 'returned_at', returnedTo: 'returned_to', checkedOutBy: 'checked_out_by' },
} as const

const CANDIDATES = {
  bookTitle: ['title', 'name', 'book_title'],
  bookAuthor: ['author', 'authors', 'author_name', 'creator'],
  bookIsbn: ['isbn', 'isbn13', 'isbn_13', 'isbn10', 'isbn_10'],
  readerName: ['full_name', 'name', 'display_name', 'reader_name'],
  readerActive: ['is_active', 'active'],
  loanDue: ['due_at', 'due_date', 'due_on'],
  loanCheckedOut: ['checked_out_at', 'loaned_at', 'borrowed_at', 'created_at'],
  createdAt: ['created_at', 'inserted_at'],
} as const
export type Candidate = keyof typeof CANDIDATES

/** Columns managed by the database / functions, never edited from forms. */
export const SYSTEM_COLUMNS = new Set([
  'id', 'created_at', 'updated_at', 'inserted_at', 'profile_id',
  'checked_out_by', 'returned_to', 'created_by', 'updated_by',
])

export function colFor(row: Row | null | undefined, which: Candidate): string | undefined {
  if (!row) return undefined
  return CANDIDATES[which].find((c) => c in row)
}

export function val(row: Row | null | undefined, which: Candidate): unknown {
  const c = colFor(row, which)
  return c && row ? row[c] : undefined
}

const CANDIDATE_LABELS: Record<Candidate, string> = {
  bookTitle: 'book title', bookAuthor: 'book author', bookIsbn: 'ISBN', readerName: 'reader name',
  readerActive: 'reader active flag', loanDue: 'loan due date', loanCheckedOut: 'loan checkout date', createdAt: 'created date',
}

/**
 * Reports which fields could not be matched to a real column in the returned rows.
 * With no rows there is nothing to inspect, so nothing is reported as missing.
 */
export function unresolved(rows: Row[] | null | undefined, which: Candidate[]): { field: string; tried: readonly string[] }[] {
  if (!rows?.length) return []
  return which
    .filter((w) => !rows.some((r) => colFor(r, w)))
    .map((w) => ({ field: CANDIDATE_LABELS[w], tried: CANDIDATES[w] }))
}

export function str(v: unknown): string {
  if (v === null || v === undefined) return ''
  if (Array.isArray(v)) return v.join(', ')
  if (typeof v === 'object') return JSON.stringify(v)
  return String(v)
}

export function bookTitle(b: Row | null | undefined): string {
  return str(val(b, 'bookTitle')) || (b?.id ? `Book ${String(b.id).slice(0, 8)}` : 'Unknown book')
}
export function bookAuthor(b: Row | null | undefined): string {
  return str(val(b, 'bookAuthor'))
}
export function readerName(r: Row | null | undefined): string {
  if (!r) return 'Unknown reader'
  const n = str(val(r, 'readerName'))
  if (n) return n
  const first = str(r.first_name)
  const last = str(r.last_name)
  if (first || last) return `${first} ${last}`.trim()
  return str(r[COL.readers.email]) || `Reader ${String(r.id ?? '').slice(0, 8)}`
}
export function readerActive(r: Row | null | undefined): boolean | undefined {
  const v = val(r, 'readerActive')
  return typeof v === 'boolean' ? v : undefined
}

/** Embedded relation can come back as an object or a one-element array. */
export function one(v: unknown): Row | null {
  if (Array.isArray(v)) return (v[0] as Row) ?? null
  return (v as Row) ?? null
}
export function many(v: unknown): Row[] {
  if (Array.isArray(v)) return v as Row[]
  return v ? [v as Row] : []
}

export function todayISO(): string {
  const d = new Date()
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export function addDaysISO(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

function dateOnly(v: unknown): string | null {
  if (typeof v !== 'string' || !v) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(v)) return v
  const d = new Date(v)
  if (Number.isNaN(d.getTime())) return null
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`
}

export type LoanState = 'active' | 'overdue' | 'returned' | string

/**
 * Overdue = status is explicitly 'overdue', or status is 'active' AND the due date is before today.
 * A missing return date alone never makes a loan overdue.
 */
export function loanState(loan: Row): LoanState {
  const status = str(loan[COL.loans.status])
  if (status === 'overdue') return 'overdue'
  if (status === LOAN_ACTIVE) {
    const due = dateOnly(val(loan, 'loanDue'))
    if (due && due < todayISO()) return 'overdue'
    return 'active'
  }
  return status || 'unknown'
}

export function daysOverdue(loan: Row): number {
  const due = dateOnly(val(loan, 'loanDue'))
  if (!due) return 0
  const ms = new Date(todayISO()).getTime() - new Date(due).getTime()
  return Math.max(0, Math.round(ms / 86400000))
}

export function fmtDate(v: unknown): string {
  if (typeof v !== 'string' || !v) return '—'
  const d = /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(`${v}T00:00:00`) : new Date(v)
  if (Number.isNaN(d.getTime())) return v
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

export function humanize(col: string): string {
  return col.replace(/_/g, ' ').replace(/^\w/, (c) => c.toUpperCase())
}

/** Client-side search across every string/number column of a row. */
export function matches(row: Row, q: string): boolean {
  if (!q.trim()) return true
  const needle = q.trim().toLowerCase()
  return Object.entries(row).some(([k, v]) => {
    if (k === 'id' || v === null || typeof v === 'object') return false
    return String(v).toLowerCase().includes(needle)
  })
}
