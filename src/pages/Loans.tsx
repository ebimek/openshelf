import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BookPlus, Repeat } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { useQuery } from '../lib/useQuery'
import { fetchLoans } from '../lib/loans'
import { bookTitle, loanState, one, readerName, matches, unresolved, type Row } from '../lib/schema'
import { Button, Card, EmptyState, ErrorState, PageHeader, Pager, SchemaNotice, SearchInput, TableSkeleton, Tabs } from '../components/ui'
import { LoansTable, sortLoans } from '../components/LoansTable'
import { CheckoutDialog } from '../components/CheckoutDialog'

type Tab = 'current' | 'overdue' | 'returned' | 'all'
const PAGE = 25

export function Loans() {
  const { isStaff } = useAuth()
  const [params, setParams] = useSearchParams()
  const tab = (params.get('tab') as Tab) || 'current'
  const q = useQuery(fetchLoans)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [checkout, setCheckout] = useState(false)
  const all = q.data ?? []

  const inTab = (l: Row, t: Tab) => {
    const s = loanState(l)
    return t === 'all' || (t === 'current' ? s === 'active' || s === 'overdue' : s === t)
  }
  const rows = useMemo(() => sortLoans(all.filter((l) => inTab(l, tab)).filter((l) =>
    !search.trim() || matches(l, search) || [bookTitle(one(l.books)), readerName(one(l.readers))].some((s) => s.toLowerCase().includes(search.trim().toLowerCase())))), [all, tab, search])

  return (
    <>
      <PageHeader title={isStaff ? 'Loans' : 'My loans'} actions={isStaff && <Button onClick={() => setCheckout(true)}><BookPlus className="size-4" />Check out</Button>} />
      <SchemaNotice table="loans" missing={unresolved(all, ['loanDue', 'loanCheckedOut'])} />
      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
          <Tabs value={tab} onChange={(v) => { setParams({ tab: v }); setPage(0) }} items={(['current', 'overdue', 'returned', 'all'] as Tab[]).map((t) => ({
            value: t, label: { current: 'On loan', overdue: 'Overdue', returned: 'Returned', all: 'All' }[t], count: q.data ? all.filter((l) => inTab(l, t)).length : undefined }))} />
          <div className="lg:ml-auto"><SearchInput placeholder="Search book or reader…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(0) }} /></div>
        </div>
        {q.loading ? <TableSkeleton /> : q.error ? <ErrorState error={q.error} onRetry={q.reload} /> : !rows.length ? (
          <EmptyState icon={<Repeat className="size-6" />} title={all.length ? 'No loans in this view' : 'No loans yet'} body={all.length ? 'Try another tab or search.' : isStaff ? 'Check out a book to create the first loan.' : 'Books you borrow will appear here.'} />
        ) : <LoansTable loans={rows.slice(page * PAGE, page * PAGE + PAGE)} canReturn={isStaff} onChanged={q.reload} hideReader={!isStaff} linkReaders={isStaff} />}
        <Pager page={page} pages={Math.ceil(rows.length / PAGE)} onPage={setPage} />
      </Card>
      <CheckoutDialog open={checkout} onClose={() => setCheckout(false)} onDone={q.reload} />
    </>
  )
}
