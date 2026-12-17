import { Link } from 'react-router-dom'
import {
  bookTitle,
  daysOverdue,
  fmtDate,
  loanState,
  one,
  readerName,
  str,
  val,
  COL,
  type Row,
} from '../lib/schema'
import { LoanBadge } from './ui'
import { ReturnButton } from './ReturnButton'

type Props = {
  loans: Row[]
  canReturn: boolean
  onChanged: () => void
  hideBook?: boolean
  hideReader?: boolean
  linkReaders?: boolean
}

export function LoansTable({
  loans,
  canReturn,
  onChanged,
  hideBook,
  hideReader,
  linkReaders,
}: Props) {
  const columnCount =
    Number(!hideBook) +
    Number(!hideReader) +
    4 +
    Number(canReturn)

  return (
    <div className="overflow-hidden rounded-xl border border-line bg-white">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] text-left text-sm">
          <caption className="sr-only">Library borrowing records</caption>

          <thead className="border-b border-line bg-surface">
            <tr>
              {!hideBook && (
                <th scope="col" className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-muted">
                  Book
                </th>
              )}

              {!hideReader && (
                <th scope="col" className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-muted">
                  Reader
                </th>
              )}

              <th scope="col" className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-muted">
                Checked out
              </th>

              <th scope="col" className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-muted">
                Due date
              </th>

              <th scope="col" className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-muted">
                Returned
              </th>

              <th scope="col" className="px-5 py-3.5 text-xs font-semibold uppercase tracking-wide text-muted">
                Status
              </th>

              {canReturn && (
                <th scope="col" className="px-5 py-3.5 text-right text-xs font-semibold uppercase tracking-wide text-muted">
                  Actions
                </th>
              )}
            </tr>
          </thead>

          <tbody className="divide-y divide-line">
            {loans.length === 0 ? (
              <tr>
                <td
                  colSpan={columnCount}
                  className="px-5 py-12 text-center"
                >
                  <p className="font-medium text-ink">No borrowing records</p>
                  <p className="mt-1 text-sm text-muted">
                    Borrowing activity will appear here when available.
                  </p>
                </td>
              </tr>
            ) : (
              loans.map((loan) => {
                const state = loanState(loan)
                const book = one(loan.books)
                const reader = one(loan.readers)

                return (
                  <tr
                    key={str(loan.id)}
                    className={`transition-colors hover:bg-surface/70 ${
                      state === 'overdue' ? 'bg-red-50/40' : ''
                    }`}
                  >
                    {!hideBook && (
                      <td className="px-5 py-4">
                        {book?.id ? (
                          <Link
                            className="font-medium text-ink hover:text-primary hover:underline"
                            to={`/catalog/${str(book.id)}`}
                          >
                            {bookTitle(book)}
                          </Link>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                    )}

                    {!hideReader && (
                      <td className="px-5 py-4">
                        {reader?.id && linkReaders ? (
                          <Link
                            className="font-medium text-ink hover:text-primary hover:underline"
                            to={`/readers/${str(reader.id)}`}
                          >
                            {readerName(reader)}
                          </Link>
                        ) : (
                          <span className="text-ink">{readerName(reader)}</span>
                        )}
                      </td>
                    )}

                    <td className="whitespace-nowrap px-5 py-4 text-muted">
                      {fmtDate(val(loan, 'loanCheckedOut'))}
                    </td>

                    <td
                      className={`whitespace-nowrap px-5 py-4 ${
                        state === 'overdue'
                          ? 'font-semibold text-red-700'
                          : 'text-muted'
                      }`}
                    >
                      {fmtDate(val(loan, 'loanDue'))}
                    </td>

                    <td className="whitespace-nowrap px-5 py-4 text-muted">
                      {fmtDate(loan[COL.loans.returnedAt])}
                    </td>

                    <td className="px-5 py-4">
                      <LoanBadge
                        state={state}
                        days={
                          state === 'overdue'
                            ? daysOverdue(loan)
                            : undefined
                        }
                      />
                    </td>

                    {canReturn && (
                      <td className="whitespace-nowrap px-5 py-4 text-right">
                        {(state === 'active' || state === 'overdue') && (
                          <ReturnButton
                            loan={loan}
                            onDone={onChanged}
                          />
                        )}
                      </td>
                    )}
                  </tr>
                )
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export function sortLoans(loans: Row[]): Row[] {
  const rank = (loan: Row) =>
    ({ overdue: 0, active: 1 } as Record<string, number>)[
      loanState(loan)
    ] ?? 2

  return [...loans].sort(
    (a, b) =>
      rank(a) - rank(b) ||
      str(val(b, 'loanCheckedOut')).localeCompare(
        str(val(a, 'loanCheckedOut')),
      ),
  )
}
