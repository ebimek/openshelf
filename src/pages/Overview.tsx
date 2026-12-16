import { Link } from 'react-router-dom'
import { AlertTriangle, BookOpen, Repeat, Users } from 'lucide-react'
import { db } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { useQuery } from '../lib/useQuery'
import { fetchLoans } from '../lib/loans'
import {
  bookTitle,
  daysOverdue,
  fmtDate,
  loanState,
  one,
  readerName,
  unresolved,
  val,
  type Row,
} from '../lib/schema'
import {
  Card,
  ErrorState,
  EmptyState,
  LoanBadge,
  PageHeader,
  SchemaNotice,
  TableSkeleton,
} from '../components/ui'

async function count(table: string) {
  const { count, error } = await db()
    .from(table)
    .select('*', { count: 'exact', head: true })

  if (error) throw error
  return count ?? 0
}

export function Overview() {
  const { isStaff } = useAuth()

  const q = useQuery(async () => {
    const [books, readers, loans] = await Promise.all([
      count('books'),
      isStaff ? count('readers') : Promise.resolve(null),
      fetchLoans(),
    ])

    return { books, readers, loans }
  }, [isStaff])

  const loans = q.data?.loans ?? []

  const active = loans.filter(
    (l) => loanState(l) === 'active'
  )

  const overdue = loans
    .filter((l) => loanState(l) === 'overdue')
    .sort((a, b) => daysOverdue(b) - daysOverdue(a))

  const stats = [
    {
      label: 'Books in catalog',
      value: q.data?.books,
      icon: BookOpen,
      to: '/catalog',
    },
    ...(isStaff
      ? [{
          label: 'Registered readers',
          value: q.data?.readers ?? undefined,
          icon: Users,
          to: '/readers',
        }]
      : []),
    {
      label: isStaff ? 'Active loans' : 'My active loans',
      value: q.data
        ? active.length + overdue.length
        : undefined,
      icon: Repeat,
      to: '/loans',
    },
    {
      label: isStaff ? 'Overdue loans' : 'My overdue books',
      value: q.data ? overdue.length : undefined,
      icon: AlertTriangle,
      to: '/loans?tab=overdue',
      alert: overdue.length > 0,
    },
  ]

  return (
    <>
      <PageHeader
        title={isStaff ? 'Overview' : 'My Dashboard'}
        subtitle={new Date().toLocaleDateString(undefined, {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
        })}
      />

      {q.error ? (
        <Card>
          <ErrorState error={q.error} onRetry={q.reload} />
        </Card>
      ) : (
        <>
          <SchemaNotice
            table="loans"
            missing={unresolved(loans, ['loanDue'])}
          />

          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {stats.map((s) => (
              <Link
                key={s.label}
                to={s.to}
                className="group rounded-2xl border border-line bg-card p-5 transition hover:border-shelf/40 hover:shadow-sm"
              >
                <div className="flex items-center justify-between text-sm text-muted">
                  {s.label}
                  <s.icon
                    className={`size-4 ${
                      s.alert ? 'text-red-600' : 'text-shelf'
                    }`}
                  />
                </div>

                {s.value === undefined ? (
                  <div className="skeleton mt-3 h-8 w-16" />
                ) : (
                  <p
                    className={`mt-2 font-display text-3xl font-semibold ${
                      s.alert ? 'text-red-700' : ''
                    }`}
                  >
                    {s.value}
                  </p>
                )}
              </Link>
            ))}
          </div>

          <Card className="mt-6">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <h2 className="font-medium">
                {isStaff ? 'Overdue loans' : 'My overdue books'}
              </h2>

              <Link
                to="/loans?tab=overdue"
                className="text-sm text-shelf hover:underline"
              >
                View all
              </Link>
            </div>

            {q.loading ? (
              <TableSkeleton rows={4} />
            ) : !overdue.length ? (
              <EmptyState
                title="Nothing overdue"
                body={
                  isStaff
                    ? 'All active loans are within their due dates.'
                    : 'You have no overdue books. Keep enjoying your reading!'
                }
              />
            ) : (
              <ul className="divide-y divide-line">
                {overdue.slice(0, 8).map((l: Row) => (
                  <li
                    key={String(l.id)}
                    className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 text-sm"
                  >
                    <span className="min-w-0 flex-1 truncate font-medium">
                      {bookTitle(one(l.books))}
                    </span>

                    {isStaff && (
                      <span className="text-muted">
                        {readerName(one(l.readers))}
                      </span>
                    )}

                    <span className="text-muted">
                      Due {fmtDate(val(l, 'loanDue'))}
                    </span>

                    <LoanBadge
                      state="overdue"
                      days={daysOverdue(l)}
                    />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </>
  )
}
