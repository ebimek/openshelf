import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Plus, Users } from 'lucide-react'
import { db } from '../lib/supabase'
import { must, useQuery } from '../lib/useQuery'
import { COL, LOAN_ACTIVE, many, matches, readerActive, readerName, str, type Row } from '../lib/schema'
import { Badge, Button, Card, EmptyState, ErrorState, PageHeader, Pager, SearchInput, TableSkeleton, Tabs } from '../components/ui'
import { READER_KNOWN_FIELDS, RecordForm } from '../components/RecordForm'

const PAGE = 20
type Filter = 'all' | 'active' | 'inactive'

export function Readers() {
  const q = useQuery(async () => must(await db().from('readers').select('*, loans(status)')) as Row[])
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [page, setPage] = useState(0)
  const [adding, setAdding] = useState(false)
  const all = q.data ?? []
  const hasActiveFlag = all.some((r) => readerActive(r) !== undefined)

  const rows = useMemo(() => all
    .filter((r) => matches(r, search))
    .filter((r) => filter === 'all' || (filter === 'active' ? readerActive(r) !== false : readerActive(r) === false))
    .sort((a, b) => readerName(a).localeCompare(readerName(b))), [all, search, filter])
  const pages = Math.ceil(rows.length / PAGE)

  return (
    <>
      <PageHeader title="Readers" subtitle={q.data ? `${all.length} registered` : undefined} actions={<Button onClick={() => setAdding(true)}><Plus className="size-4" />Add reader</Button>} />
      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center">
          <SearchInput placeholder="Search name, email…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(0) }} />
          {hasActiveFlag && <div className="sm:ml-auto"><Tabs value={filter} onChange={(v) => { setFilter(v); setPage(0) }} items={[{ value: 'all', label: 'All' }, { value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive' }]} /></div>}
        </div>
        {q.loading ? <TableSkeleton /> : q.error ? <ErrorState error={q.error} onRetry={q.reload} /> : !all.length ? (
          <EmptyState icon={<Users className="size-6" />} title="No readers yet" body="Register library members to start lending." action={<Button onClick={() => setAdding(true)}><Plus className="size-4" />Add reader</Button>} />
        ) : !rows.length ? <EmptyState title="No matching readers" /> : (
          <ul className="divide-y divide-line">
            {rows.slice(page * PAGE, page * PAGE + PAGE).map((r) => {
              const out = many(r.loans).filter((l) => l[COL.loans.status] === LOAN_ACTIVE).length
              return (
                <li key={str(r.id)}>
                  <Link to={`/readers/${str(r.id)}`} className="flex items-center gap-4 px-5 py-3 hover:bg-paper/60">
                    <div className="grid size-10 shrink-0 place-items-center rounded-full bg-shelf-50 font-medium text-shelf">{readerName(r).charAt(0).toUpperCase()}</div>
                    <div className="min-w-0 flex-1"><p className="truncate font-medium">{readerName(r)}</p><p className="truncate text-sm text-muted">{str(r[COL.readers.email])}</p></div>
                    {out > 0 && <Badge tone="blue">{out} on loan</Badge>}
                    {readerActive(r) === false && <Badge>Inactive</Badge>}
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
        <Pager page={page} pages={pages} onPage={setPage} />
      </Card>
      <RecordForm open={adding} onClose={() => setAdding(false)} table="readers" title="Add reader" sampleRows={all.map(({ loans: _l, ...r }) => r)} knownFields={READER_KNOWN_FIELDS} onSaved={q.reload} />
    </>
  )
}
