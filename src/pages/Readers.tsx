import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Users, BookOpen, ChevronRight } from 'lucide-react'
import { db } from '../lib/supabase'
import { must, useQuery } from '../lib/useQuery'
import {
  COL, LOAN_ACTIVE, many, matches, readerActive,
  readerName, str, type Row,
} from '../lib/schema'
import {
  Badge, Button, Card, EmptyState, ErrorState,
  PageHeader, Pager, SearchInput, TableSkeleton, Tabs,
} from '../components/ui'
import { READER_KNOWN_FIELDS, RecordForm } from '../components/RecordForm'

const PAGE = 20
type Filter = 'all' | 'active' | 'inactive'

export function Readers() {
  const q = useQuery(async () =>
    must(await db().from('readers').select('*, loans(status)')) as Row[]
  )

  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [page, setPage] = useState(0)
  const [adding, setAdding] = useState(false)

  const all = q.data ?? []
  const hasActiveFlag = all.some((r) => readerActive(r) !== undefined)

  const rows = useMemo(() =>
    all
      .filter((r) => matches(r, search))
      .filter((r) =>
        filter === 'all' ||
        (filter === 'active'
          ? readerActive(r) !== false
          : readerActive(r) === false)
      )
      .sort((a, b) => readerName(a).localeCompare(readerName(b))),
    [all, search, filter]
  )

  const pages = Math.ceil(rows.length / PAGE)

  return (
    <>
      <PageHeader
        title="Readers"
        subtitle="Manage library members and their borrowing activity."
        actions={
          <Button onClick={() => setAdding(true)}>
            <Plus className="size-4" />
            Add reader
          </Button>
        }
      />

      <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Card className="p-4">
          <p className="text-xs font-medium text-muted">Total readers</p>
          <p className="mt-2 font-display text-2xl font-semibold tabular-nums">
            {all.length}
          </p>
        </Card>

        <Card className="p-4">
          <p className="text-xs font-medium text-muted">Matching readers</p>
          <p className="mt-2 font-display text-2xl font-semibold tabular-nums">
            {rows.length}
          </p>
        </Card>

        <Card className="col-span-2 p-4 sm:col-span-1">
          <p className="text-xs font-medium text-muted">Currently displayed</p>
          <p className="mt-2 font-display text-2xl font-semibold tabular-nums">
            {Math.min(PAGE, Math.max(0, rows.length - page * PAGE))}
          </p>
        </Card>
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center">
          <SearchInput
            placeholder="Search name or email..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value)
              setPage(0)
            }}
          />

          {hasActiveFlag && (
            <div className="sm:ml-auto">
              <Tabs
                value={filter}
                onChange={(v) => {
                  setFilter(v)
                  setPage(0)
                }}
                items={[
                  { value: 'all', label: 'All' },
                  { value: 'active', label: 'Active' },
                  { value: 'inactive', label: 'Inactive' },
                ]}
              />
            </div>
          )}
        </div>

        {q.loading ? (
          <TableSkeleton />
        ) : q.error ? (
          <ErrorState error={q.error} onRetry={q.reload} />
        ) : !all.length ? (
          <EmptyState
            icon={<Users className="size-6" />}
            title="No readers yet"
            body="Register library members to start lending."
            action={
              <Button onClick={() => setAdding(true)}>
                <Plus className="size-4" />
                Add reader
              </Button>
            }
          />
        ) : !rows.length ? (
          <EmptyState
            title="No matching readers"
            body="Try a different search or filter."
          />
        ) : (
          <ul className="divide-y divide-line">
            {rows.slice(page * PAGE, page * PAGE + PAGE).map((r) => {
              const out = many(r.loans).filter(
                (l) => l[COL.loans.status] === LOAN_ACTIVE
              ).length

              const name = readerName(r)

              return (
                <li key={str(r.id)}>
                  <Link
                    to={`/readers/${str(r.id)}`}
                    className="group flex items-center gap-3 px-4 py-4 transition-colors hover:bg-paper/70 sm:px-5"
                  >
                    <div className="grid size-11 shrink-0 place-items-center rounded-full bg-shelf-50 font-display text-lg font-semibold text-shelf">
                      {name.charAt(0).toUpperCase()}
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-ink">
                        {name}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-muted">
                        {str(r[COL.readers.email])}
                      </p>
                    </div>

                    <div className="hidden items-center gap-2 sm:flex">
                      {out > 0 && (
                        <Badge tone="blue">
                          <BookOpen className="mr-1 inline size-3" />
                          {out} on loan
                        </Badge>
                      )}

                      {readerActive(r) === false && (
                        <Badge>Inactive</Badge>
                      )}

                      {readerActive(r) === true && (
                        <Badge tone="green">Active</Badge>
                      )}
                    </div>

                    <ChevronRight className="size-4 shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-shelf" />
                  </Link>
                </li>
              )
            })}
          </ul>
        )}

        {!q.loading && !q.error && pages > 1 && (
          <div className="border-t border-line px-4 py-3">
            <Pager page={page} pages={pages} onPage={setPage} />
          </div>
        )}
      </Card>

      <RecordForm
        open={adding}
        onClose={() => setAdding(false)}
        table="readers"
        title="Add reader"
        sampleRows={all.map(({ loans: _l, ...r }) => r)}
        knownFields={READER_KNOWN_FIELDS}
        onSaved={q.reload}
      />
    </>
  )
}
