import { useMemo } from 'react'
import { db } from '../lib/supabase'
import { must, useQuery } from '../lib/useQuery'
import { fetchLoans, availableCopies } from '../lib/loans'
import { COL, bookTitle, daysOverdue, loanState, one, readerName, str, unresolved, type Row } from '../lib/schema'
import { Card, EmptyState, ErrorState, LoanBadge, PageHeader, SchemaNotice, Spinner } from '../components/ui'

export function Reports() {
  const q = useQuery(async () => {
    const [loans, books, readers] = await Promise.all([
      fetchLoans(),
      db().from('books').select('*, loans(status)').then(must),
      db().from('readers').select('*', { count: 'exact', head: true }).then((r) => { if (r.error) throw r.error; return r.count ?? 0 }),
    ])
    return { loans, books: books as Row[], readers }
  })

  const r = useMemo(() => {
    if (!q.data) return null
    const { loans, books, readers } = q.data
    const states = loans.map(loanState)
    const copies = books.reduce((s, b) => s + (Number(b[COL.books.totalCopies]) || 0), 0)
    const available = books.reduce((s, b) => s + Math.max(0, availableCopies(b) ?? 0), 0)
    const byBook = new Map<string, { book: Row | null; n: number }>()
    loans.forEach((l) => { const b = one(l.books); const k = str(b?.id); const e = byBook.get(k) ?? { book: b, n: 0 }; e.n++; byBook.set(k, e) })
    const byReader = new Map<string, { reader: Row | null; n: number }>()
    loans.forEach((l) => { const x = one(l.readers); const k = str(x?.id); const e = byReader.get(k) ?? { reader: x, n: 0 }; e.n++; byReader.set(k, e) })
    return {
      titles: books.length, copies, available, readers,
      active: states.filter((s) => s === 'active').length,
      overdue: states.filter((s) => s === 'overdue').length,
      returned: states.filter((s) => s === 'returned').length,
      total: loans.length,
      topBooks: [...byBook.values()].sort((a, b) => b.n - a.n).slice(0, 8),
      topReaders: [...byReader.values()].sort((a, b) => b.n - a.n).slice(0, 8),
      overdueList: loans.filter((l) => loanState(l) === 'overdue').sort((a, b) => daysOverdue(b) - daysOverdue(a)),
    }
  }, [q.data])

  if (q.loading) return <><PageHeader title="Reports" /><Spinner /></>
  if (q.error || !r) return <><PageHeader title="Reports" /><Card><ErrorState error={q.error} onRetry={q.reload} /></Card></>

  const tiles = [
    ['Titles', r.titles], ['Total copies', r.copies], ['Copies available', r.available], ['Registered readers', r.readers],
    ['Loans on time', r.active], ['Overdue loans', r.overdue], ['Returned loans', r.returned], ['All-time loans', r.total],
  ] as const
  const max = Math.max(1, ...r.topBooks.map((t) => t.n))

  return (
    <>
      <PageHeader title="Reports" subtitle="Calculated live from your catalog, readers and loans." />
      <SchemaNotice table="loans" missing={unresolved(q.data?.loans, ['loanDue'])} />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
        {tiles.map(([label, value]) => (
          <Card key={label} className="p-5"><p className="text-sm text-muted">{label}</p><p className={`mt-1 font-display text-3xl font-semibold ${label === 'Overdue loans' && value > 0 ? 'text-red-700' : ''}`}>{value}</p></Card>
        ))}
      </div>
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card>
          <h2 className="border-b border-line px-5 py-4 font-medium">Most borrowed books</h2>
          {!r.topBooks.length ? <EmptyState title="No loans recorded" /> : (
            <ol className="space-y-3 p-5">
              {r.topBooks.map((t, i) => (
                <li key={i} className="text-sm">
                  <div className="flex justify-between gap-3"><span className="truncate">{bookTitle(t.book)}</span><span className="tabular-nums text-muted">{t.n}</span></div>
                  <div className="mt-1 h-2 rounded-full bg-shelf-50"><div className="h-2 rounded-full bg-shelf" style={{ width: `${(t.n / max) * 100}%` }} /></div>
                </li>
              ))}
            </ol>
          )}
        </Card>
        <Card>
          <h2 className="border-b border-line px-5 py-4 font-medium">Most active readers</h2>
          {!r.topReaders.length ? <EmptyState title="No loans recorded" /> : (
            <ul className="divide-y divide-line">{r.topReaders.map((t, i) => <li key={i} className="flex justify-between px-5 py-2.5 text-sm"><span className="truncate">{readerName(t.reader)}</span><span className="tabular-nums text-muted">{t.n} loans</span></li>)}</ul>
          )}
        </Card>
      </div>
      <Card className="mt-6">
        <h2 className="border-b border-line px-5 py-4 font-medium">Overdue report</h2>
        {!r.overdueList.length ? <EmptyState title="No overdue loans" /> : (
          <ul className="divide-y divide-line">{r.overdueList.map((l) => (
            <li key={str(l.id)} className="flex flex-wrap items-center gap-x-4 px-5 py-3 text-sm"><span className="flex-1 font-medium">{bookTitle(one(l.books))}</span><span className="text-muted">{readerName(one(l.readers))}</span><LoanBadge state="overdue" days={daysOverdue(l)} /></li>
          ))}</ul>
        )}
      </Card>
    </>
  )
}
