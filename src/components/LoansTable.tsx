import { Link } from 'react-router-dom'
import { bookTitle, daysOverdue, fmtDate, loanState, one, readerName, str, val, COL, type Row } from '../lib/schema'
import { LoanBadge } from './ui'
import { ReturnButton } from './ReturnButton'

type Props = { loans: Row[]; canReturn: boolean; onChanged: () => void; hideBook?: boolean; hideReader?: boolean; linkReaders?: boolean }

export function LoansTable({ loans, canReturn, onChanged, hideBook, hideReader, linkReaders }: Props) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-line text-xs uppercase tracking-wide text-muted">
          <tr>
            {!hideBook && <th className="px-5 py-3 font-medium">Book</th>}
            {!hideReader && <th className="px-5 py-3 font-medium">Reader</th>}
            <th className="px-5 py-3 font-medium">Checked out</th>
            <th className="px-5 py-3 font-medium">Due</th>
            <th className="px-5 py-3 font-medium">Returned</th>
            <th className="px-5 py-3 font-medium">Status</th>
            {canReturn && <th className="px-5 py-3"><span className="sr-only">Actions</span></th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-line">
          {loans.map((l) => {
            const state = loanState(l)
            const book = one(l.books)
            const reader = one(l.readers)
            return (
              <tr key={str(l.id)} className={state === 'overdue' ? 'bg-red-50/40' : ''}>
                {!hideBook && <td className="px-5 py-3 font-medium">{book?.id ? <Link className="hover:underline" to={`/catalog/${str(book.id)}`}>{bookTitle(book)}</Link> : '—'}</td>}
                {!hideReader && <td className="px-5 py-3">{reader?.id && linkReaders ? <Link className="hover:underline" to={`/readers/${str(reader.id)}`}>{readerName(reader)}</Link> : readerName(reader)}</td>}
                <td className="px-5 py-3 text-muted">{fmtDate(val(l, 'loanCheckedOut'))}</td>
                <td className={`px-5 py-3 ${state === 'overdue' ? 'font-medium text-red-700' : 'text-muted'}`}>{fmtDate(val(l, 'loanDue'))}</td>
                <td className="px-5 py-3 text-muted">{fmtDate(l[COL.loans.returnedAt])}</td>
                <td className="px-5 py-3"><LoanBadge state={state} days={state === 'overdue' ? daysOverdue(l) : undefined} /></td>
                {canReturn && <td className="px-5 py-3 text-right">{(state === 'active' || state === 'overdue') && <ReturnButton loan={l} onDone={onChanged} />}</td>}
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

export function sortLoans(loans: Row[]): Row[] {
  const rank = (l: Row) => ({ overdue: 0, active: 1 } as Record<string, number>)[loanState(l)] ?? 2
  return [...loans].sort((a, b) => rank(a) - rank(b) || str(val(b, 'loanCheckedOut')).localeCompare(str(val(a, 'loanCheckedOut'))))
}
