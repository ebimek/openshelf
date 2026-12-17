import { useMemo } from 'react'
import {
  AlertCircle,
  BookCopy,
  BookOpen,
  CheckCircle2,
  Clock3,
  Users,
} from 'lucide-react'
import { db } from '../lib/supabase'
import { must, useQuery } from '../lib/useQuery'
import { fetchLoans, availableCopies } from '../lib/loans'
import {
  COL,
  bookTitle,
  daysOverdue,
  loanState,
  one,
  readerName,
  str,
  unresolved,
  type Row,
} from '../lib/schema'
import {
  Card,
  EmptyState,
  ErrorState,
  LoanBadge,
  PageHeader,
  SchemaNotice,
  Spinner,
} from '../components/ui'

export function Reports() {
  const q = useQuery(async () => {
    const [loans, books, readers] = await Promise.all([
      fetchLoans(),
      db().from('books').select('*, loans(status)').then(must),
      db()
        .from('readers')
        .select('*', { count: 'exact', head: true })
        .then((r) => {
          if (r.error) throw r.error
          return r.count ?? 0
        }),
    ])

    return { loans, books: books as Row[], readers }
  })

  const r = useMemo(() => {
    if (!q.data) return null

    const { loans, books, readers } = q.data
    const states = loans.map(loanState)

    const copies = books.reduce(
      (sum, book) => sum + (Number(book[COL.books.totalCopies]) || 0),
      0,
    )

    const available = books.reduce(
      (sum, book) => sum + Math.max(0, availableCopies(book) ?? 0),
      0,
    )

    const byBook = new Map<string, { book: Row | null; n: number }>()
    loans.forEach((loan) => {
      const book = one(loan.books)
      const key = str(book?.id)
      const entry = byBook.get(key) ?? { book, n: 0 }
      entry.n++
      byBook.set(key, entry)
    })

    const byReader = new Map<string, { reader: Row | null; n: number }>()
    loans.forEach((loan) => {
      const reader = one(loan.readers)
      const key = str(reader?.id)
      const entry = byReader.get(key) ?? { reader, n: 0 }
      entry.n++
      byReader.set(key, entry)
    })

    return {
      titles: books.length,
      copies,
      available,
      readers,
      active: states.filter((state) => state === 'active').length,
      overdue: states.filter((state) => state === 'overdue').length,
      returned: states.filter((state) => state === 'returned').length,
      total: loans.length,
      topBooks: [...byBook.values()]
        .sort((a, b) => b.n - a.n)
        .slice(0, 8),
      topReaders: [...byReader.values()]
        .sort((a, b) => b.n - a.n)
        .slice(0, 8),
      overdueList: loans
        .filter((loan) => loanState(loan) === 'overdue')
        .sort((a, b) => daysOverdue(b) - daysOverdue(a)),
    }
  }, [q.data])

  if (q.loading) {
    return (
      <>
        <PageHeader title="Reports" />
        <Spinner />
      </>
    )
  }

  if (q.error || !r) {
    return (
      <>
        <PageHeader title="Reports" />
        <Card>
          <ErrorState error={q.error} onRetry={q.reload} />
        </Card>
      </>
    )
  }

  const tiles = [
    {
      label: 'Book titles',
      value: r.titles,
      icon: BookOpen,
      note: 'Unique titles in catalog',
    },
    {
      label: 'Total copies',
      value: r.copies,
      icon: BookCopy,
      note: 'Copies across all titles',
    },
    {
      label: 'Available copies',
      value: r.available,
      icon: CheckCircle2,
      note: 'Currently available',
    },
    {
      label: 'Registered readers',
      value: r.readers,
      icon: Users,
      note: 'Reader accounts',
    },
    {
      label: 'Active loans',
      value: r.active,
      icon: Clock3,
      note: 'Currently on loan',
    },
    {
      label: 'Overdue loans',
      value: r.overdue,
      icon: AlertCircle,
      note: 'Past their due date',
    },
  ] as const

  const max = Math.max(1, ...r.topBooks.map((item) => item.n))

  return (
    <>
      <PageHeader
        title="Reports"
        subtitle="A live overview of your library's collection and borrowing activity."
      />

      <SchemaNotice
        table="loans"
        missing={unresolved(q.data?.loans, ['loanDue'])}
      />

      <section aria-label="Library statistics">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-xs font-semibold uppercase tracking-[0.14em] text-muted">
            Library at a glance
          </h2>
          <span className="text-xs text-muted">Live data</span>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
          {tiles.map(({ label, value, icon: Icon, note }) => (
            <Card
              key={label}
              className="group p-4 transition duration-200 hover:-translate-y-0.5 hover:shadow-md sm:p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-medium leading-5 text-muted">
                  {label}
                </span>
                <span
                  className={`flex size-8 shrink-0 items-center justify-center rounded-lg ${
                    label === 'Overdue loans' && value > 0
                      ? 'bg-red-50 text-red-700'
                      : 'bg-shelf-50 text-shelf'
                  }`}
                >
                  <Icon className="size-4" />
                </span>
              </div>

              <p
                className={`mt-3 font-display text-3xl font-semibold tabular-nums ${
                  label === 'Overdue loans' && value > 0
                    ? 'text-red-700'
                    : 'text-ink'
                }`}
              >
                {value}
              </p>

              <p className="mt-1 text-[11px] text-muted">{note}</p>
            </Card>
          ))}
        </div>
      </section>

      <section className="mt-8 grid gap-5 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div>
              <h2 className="font-display text-lg font-semibold">
                Most borrowed books
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Ranked by total recorded loans
              </p>
            </div>
            <span className="rounded-full bg-shelf-50 px-2.5 py-1 text-xs font-medium text-shelf">
              Top {r.topBooks.length}
            </span>
          </div>

          {!r.topBooks.length ? (
            <div className="p-5">
              <EmptyState title="No loans recorded" />
            </div>
          ) : (
            <ol className="space-y-4 p-5">
              {r.topBooks.map((item, index) => (
                <li key={index}>
                  <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-md bg-paper text-[11px] font-semibold text-muted">
                        {index + 1}
                      </span>
                      <span className="truncate font-medium">
                        {bookTitle(item.book)}
                      </span>
                    </div>
                    <span className="shrink-0 text-xs font-semibold tabular-nums text-muted">
                      {item.n} {item.n === 1 ? 'loan' : 'loans'}
                    </span>
                  </div>

                  <div
                    className="ml-8 h-2 overflow-hidden rounded-full bg-shelf-50"
                    role="progressbar"
                    aria-label={`${bookTitle(item.book)} borrowing frequency`}
                    aria-valuenow={item.n}
                    aria-valuemin={0}
                    aria-valuemax={max}
                  >
                    <div
                      className="h-full rounded-full bg-shelf transition-all duration-500"
                      style={{ width: `${(item.n / max) * 100}%` }}
                    />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </Card>

        <Card className="overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <h2 className="font-display text-lg font-semibold">
              Most active readers
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Readers ranked by total borrowing activity
            </p>
          </div>

          {!r.topReaders.length ? (
            <div className="p-5">
              <EmptyState title="No reader activity yet" />
            </div>
          ) : (
            <ol className="divide-y divide-line">
              {r.topReaders.map((item, index) => (
                <li
                  key={index}
                  className="flex items-center justify-between gap-3 px-5 py-3"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-brass-50 text-xs font-semibold text-ink">
                      {index + 1}
                    </span>
                    <span className="truncate text-sm font-medium">
                      {readerName(item.reader)}
                    </span>
                  </div>
                  <span className="shrink-0 rounded-full bg-paper px-2.5 py-1 text-xs font-medium tabular-nums text-muted">
                    {item.n} {item.n === 1 ? 'loan' : 'loans'}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </Card>
      </section>

      <Card className="mt-6 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-semibold">
              Overdue report
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Loans that have passed their due date
            </p>
          </div>

          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              r.overdue
                ? 'bg-red-50 text-red-700'
                : 'bg-shelf-50 text-shelf'
            }`}
          >
            {r.overdue} overdue
          </span>
        </div>

        {!r.overdueList.length ? (
          <div className="p-5">
            <EmptyState title="No overdue loans" />
          </div>
        ) : (
          <ul className="divide-y divide-line">
            {r.overdueList.map((loan) => (
              <li
                key={str(loan.id)}
                className="flex flex-col gap-2 px-5 py-4 sm:flex-row sm:items-center sm:gap-4"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    {bookTitle(one(loan.books))}
                  </p>
                  <p className="mt-1 truncate text-xs text-muted">
                    {readerName(one(loan.readers))}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-3 sm:justify-end">
                  <LoanBadge
                    state="overdue"
                    days={daysOverdue(loan)}
                  />
                  <span className="text-xs font-medium tabular-nums text-red-700">
                    {daysOverdue(loan)} days late
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
        <span>{r.returned} returned loans recorded</span>
        <span>{r.total} total loans recorded</span>
      </div>
    </>
  )
}
