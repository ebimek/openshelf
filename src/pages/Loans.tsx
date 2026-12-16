import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { BookPlus, Repeat } from 'lucide-react'
import { useAuth } from '../lib/auth'
import { useQuery } from '../lib/useQuery'
import { fetchLoans } from '../lib/loans'
import {
  bookTitle,
  loanState,
  one,
  readerName,
  matches,
  unresolved,
  type Row,
} from '../lib/schema'
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  PageHeader,
  Pager,
  SchemaNotice,
  SearchInput,
  TableSkeleton,
  Tabs,
} from '../components/ui'
import { LoansTable, sortLoans } from '../components/LoansTable'
import { CheckoutDialog } from '../components/CheckoutDialog'

type Tab = 'current' | 'overdue' | 'returned' | 'all'
const PAGE = 25

export function Loans() {
  const { isStaff } = useAuth()
  const [params, setParams] = useSearchParams()

  const requestedTab = params.get('tab')
  const tab: Tab = ['current', 'overdue', 'returned', 'all'].includes(requestedTab ?? '')
    ? requestedTab as Tab
    : 'current'

  const q = useQuery(fetchLoans)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(0)
  const [checkout, setCheckout] = useState(false)

  const all = q.data ?? []

  const inTab = (loan: Row, selected: Tab) => {
    const state = loanState(loan)

    if (selected === 'all') return true
    if (selected === 'current') return state === 'active' || state === 'overdue'

    return state === selected
  }

  const rows = useMemo(() => {
    const filtered = all
      .filter((loan) => inTab(loan, tab))
      .filter((loan) => {
        if (!search.trim()) return true

        return (
          matches(loan, search) ||
          [
            bookTitle(one(loan.books)),
            readerName(one(loan.readers)),
          ].some((value) =>
            value.toLowerCase().includes(search.trim().toLowerCase())
          )
        )
      })

    return sortLoans(filtered)
  }, [all, tab, search])

  const tabItems = (['current', 'overdue', 'returned', 'all'] as Tab[]).map((value) => ({
    value,
    label: isStaff
      ? { current: 'On loan', overdue: 'Overdue', returned: 'Returned', all: 'All' }[value]
      : { current: 'Borrowed', overdue: 'Overdue', returned: 'Returned', all: 'History' }[value],
    count: q.data
      ? all.filter((loan) => inTab(loan, value)).length
      : undefined,
  }))

  return (
    <>
      <PageHeader
        title={isStaff ? 'Loans' : 'My Books'}
        subtitle={
          isStaff
            ? 'Manage checkouts, returns, and overdue books.'
            : 'Keep track of your borrowed and previously returned books.'
        }
        actions={
          isStaff && (
            <Button onClick={() => setCheckout(true)}>
              <BookPlus className="size-4" />
              Check out
            </Button>
          )
        }
      />

      <SchemaNotice
        table="loans"
        missing={unresolved(all, ['loanDue', 'loanCheckedOut'])}
      />

      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 lg:flex-row lg:items-center">
          <Tabs
            value={tab}
            onChange={(value) => {
              setParams({ tab: value })
              setPage(0)
            }}
            items={tabItems}
          />

          <div className="lg:ml-auto">
            <SearchInput
              placeholder={isStaff ? 'Search book or reader…' : 'Search your books…'}
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(0)
              }}
            />
          </div>
        </div>

        {q.loading ? (
          <TableSkeleton />
        ) : q.error ? (
          <ErrorState error={q.error} onRetry={q.reload} />
        ) : !rows.length ? (
          <EmptyState
            icon={<Repeat className="size-6" />}
            title={
              all.length
                ? 'No records in this view'
                : 'No borrowing records yet'
            }
            body={
              all.length
                ? 'Try another tab or change your search.'
                : isStaff
                  ? 'Check out a book to create the first loan.'
                  : 'Books you borrow will appear here.'
            }
          />
        ) : (
          <LoansTable
            loans={rows.slice(page * PAGE, page * PAGE + PAGE)}
            canReturn={isStaff}
            onChanged={q.reload}
            hideReader={!isStaff}
            linkReaders={isStaff}
          />
        )}

        <Pager
          page={page}
          pages={Math.ceil(rows.length / PAGE)}
          onPage={setPage}
        />
      </Card>

      {isStaff && (
        <CheckoutDialog
          open={checkout}
          onClose={() => setCheckout(false)}
          onDone={q.reload}
        />
      )}
    </>
  )
}
