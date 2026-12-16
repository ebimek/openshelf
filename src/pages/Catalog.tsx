import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Plus } from 'lucide-react'
import { db } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { must, useQuery } from '../lib/useQuery'
import { availableCopies } from '../lib/loans'
import { COL, bookAuthor, bookTitle, matches, str, unresolved, val, type Row } from '../lib/schema'
import { Badge, BookSpine, Button, Card, EmptyState, ErrorState, PageHeader, Pager, SchemaNotice, SearchInput, TableSkeleton } from '../components/ui'
import { BOOK_KNOWN_FIELDS, RecordForm } from '../components/RecordForm'

const PAGE = 20
type Sort = 'title' | 'author' | 'year'

export function Catalog() {
  const { isStaff } = useAuth()
  const q = useQuery(async () => must(await db().from('books').select('*, loans(status)')) as Row[])
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<Sort>('title')
  const [onlyAvailable, setOnlyAvailable] = useState(false)
  const [page, setPage] = useState(0)
  const [adding, setAdding] = useState(false)

  const rows = useMemo(() => {
    let r = (q.data ?? []).filter((b) => matches(b, search))
    if (onlyAvailable && isStaff) r = r.filter((b) => (availableCopies(b) ?? 0) > 0)
    const key = (b: Row) => sort === 'title' ? bookTitle(b) : sort === 'author' ? bookAuthor(b) : str(b[COL.books.publicationYear])
    return [...r].sort((a, b) => key(a).localeCompare(key(b), undefined, { numeric: true }))
  }, [q.data, search, sort, onlyAvailable, isStaff])
  const pages = Math.ceil(rows.length / PAGE)
  const shown = rows.slice(page * PAGE, page * PAGE + PAGE)

  return (
    <>
      <PageHeader title="Book Catalog" subtitle={q.data ? `${q.data.length} titles` : undefined}
        actions={isStaff && <Button onClick={() => setAdding(true)}><Plus className="size-4" />Add book</Button>} />
      <SchemaNotice table="books" missing={unresolved(q.data, ['bookTitle', 'bookAuthor'])} />
      <Card>
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center">
          <SearchInput placeholder="Search title, author, ISBN…" value={search} onChange={(e) => { setSearch(e.target.value); setPage(0) }} />
          <div className="flex flex-wrap items-center gap-3 sm:ml-auto">
            {isStaff && <label className="flex items-center gap-2 text-sm"><input type="checkbox" className="size-4 accent-shelf" checked={onlyAvailable} onChange={(e) => { setOnlyAvailable(e.target.checked); setPage(0) }} />Available only</label>}
            <label className="flex items-center gap-2 text-sm text-muted">Sort
              <select className="h-9 rounded-lg border border-line bg-white px-2 text-sm text-ink" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                <option value="title">Title</option><option value="author">Author</option><option value="year">Publication year</option>
              </select>
            </label>
          </div>
        </div>
        {q.loading ? <TableSkeleton /> : q.error ? <ErrorState error={q.error} onRetry={q.reload} /> : !q.data?.length ? (
          <EmptyState icon={<BookOpen className="size-6" />} title="The catalog is empty" body={isStaff ? 'Add your first book to get started.' : 'No books have been added yet.'}
            action={isStaff && <Button onClick={() => setAdding(true)}><Plus className="size-4" />Add book</Button>} />
        ) : !rows.length ? <EmptyState title="No matching books" body="Try a different search or clear the filters." /> : (
          <ul className="divide-y divide-line">
            {shown.map((b) => {
              const avail = isStaff ? availableCopies(b) : null
              return (
                <li key={str(b.id)}>
                  <Link to={`/catalog/${str(b.id)}`} className="flex items-center gap-4 px-5 py-3 hover:bg-paper/60">
                    <BookSpine title={bookTitle(b)} className="h-12 w-9 text-lg" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">{bookTitle(b)}</p>
                      <p className="truncate text-sm text-muted">{[bookAuthor(b), str(b[COL.books.publicationYear]), str(val(b, 'bookIsbn'))].filter(Boolean).join(' · ')}</p>
                    </div>
                    {avail !== null && (avail > 0 ? <Badge tone="green">{avail} of {str(b[COL.books.totalCopies])} available</Badge> : <Badge tone="red">All on loan</Badge>)}
                  </Link>
                </li>
              )
            })}
          </ul>
        )}
        <Pager page={page} pages={pages} onPage={setPage} />
      </Card>
      <RecordForm open={adding} onClose={() => setAdding(false)} table="books" title="Add book" sampleRows={(q.data ?? []).map(({ loans: _l, ...r }) => r)} knownFields={BOOK_KNOWN_FIELDS} onSaved={q.reload} />
    </>
  )
}
