import { db } from './supabase'
import { must } from './useQuery'
import { COL, LOAN_ACTIVE, many, type Row } from './schema'

/** Loans with their book and reader embedded via the loans → books / loans → readers foreign keys. */
export const LOAN_SELECT = '*, books(*), readers(*)'

export async function fetchLoans(): Promise<Row[]> {
  return must(await db().from('loans').select(LOAN_SELECT)) as Row[]
}

/** Copies not on an active loan. Under RLS non-staff only see their own loans, so this is staff-only. */
export function availableCopies(book: Row): number | null {
  const total = book[COL.books.totalCopies]
  if (typeof total !== 'number') return null
  const out = many(book.loans).filter((l) => l[COL.loans.status] === LOAN_ACTIVE).length
  return total - out
}
