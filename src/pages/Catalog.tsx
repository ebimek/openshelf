import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { BookOpen, Plus } from 'lucide-react'
import { db } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { must, useQuery } from '../lib/useQuery'
import { availableCopies } from '../lib/loans'
import {
  COL,
  bookAuthor,
  bookTitle,
  matches,
  str,
  unresolved,
  val,
  type Row,
} from '../lib/schema'
import {
  Badge,
  BookSpine,
  Button,
  Card,
  EmptyState,
  ErrorState,
  PageHeader,
  Pager,
  SchemaNotice,
  SearchInput,
  TableSkeleton,
} from '../components/ui'
import { BOOK_KNOWN_FIELDS, RecordForm } from '../components/RecordForm'

const PAGE = 20
type Sort = 'title' | 'author' | 'year'

export function Catalog() {
  const { isStaff } = useAuth()

  const q = useQuery(
    async () =>
      must(await db().from('books').select('*, loans(status)')) as Row[],
  )

  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<Sort>('title')
  const [onlyAvailable, setOnlyAvailable] = useState(false)
  const [page, setPage] = useState(0)
  const [adding, setAdding] = useState(false)

  const rows = useMemo(() => {
    let result = (q.data ?? []).filter((book) => matches(book, search))

    if (onlyAvailable && isStaff) {
      result = result.filter((book) => (availableCopies(book) ?? 0) > 0)
    }

    const sortKey = (book: Row) =>
      sort === 'title'
        ? bookTitle(book)
        : sort === 'author'
          ? bookAuthor(book)
          : str(book[COL.books.publicationYear])

    return [...result].sort((a, b) =>
      sortKey(a).localeCompare(sortKey(b), undefined, { numeric: true }),
    )
  }, [q.data, search, sort, onlyAvailable, isStaff])

  const pages = Math.ceil(rows.length / PAGE)
  const shown = rows.slice(page * PAGE, page * PAGE + PAGE)

  return (
    <>
      <PageHeader
        title="Book Catalog"
        subtitle={
          q.data
            ? `${rows.length} ${rows.length === 1 ? 'title' : 'titles'}`
            : 'Explore the library collection.'
        }
        actions={
          isStaff && (
            <Button onClick={() => setAdding(true)}>
              <Plus className="size-4" />
              Add book
            </Button>
          )
        }
      />

      <SchemaNotice
        table="books"
        missing={unresolved(q.data, ['bookTitle', 'bookAuthor'])}
      />

      <Card className="overflow-hidden">
        <div className="flex flex-col gap-4 border-b border-line bg-white/70 p-4 sm:flex-row sm:items-center sm:p-5">
          <div className="flex-1">
            <SearchInput
              placeholder="Search title, author, ISBN…"
              value={search}
              onChange={(event) => {
                setSearch(event.target.value)
                setPage(0)
              }}
            />
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {isStaff && (
              <label className="flex cursor-pointer items-center gap-2 text-sm text-ink">
                <input
                  type="checkbox"
                  className="size-4 accent-shelf"
                  checked={onlyAvailable}
                  onChange={(event) => {
                    setOnlyAvailable(event.target.checked)
                    setPage(0)
                  }}
                />
                Available only
              </label>
            )}

            <label className="flex items-center gap-2 text-sm text-muted">
              Sort by
              <select
                className="h-9 rounded-lg border border-line bg-white px-3 text-sm text-ink focus:border-shelf focus:outline-none"
                value={sort}
                onChange={(event) => {
                  setSort(event.target.value as Sort)
                  setPage(0)
                }}
              >
                <option value="title">Title</option>
                <option value="author">Author</option>
                <option value="year">Publication year</option>
              </select>
            </label>
          </div>
        </div>

        {q.loading ? (
          <TableSkeleton />
        ) : q.error ? (
          <ErrorState error={q.error} onRetry={q.reload} />
        ) : !q.data?.length ? (
          <EmptyState
            icon={<BookOpen className="size-6" />}
            title="The catalog is empty"
            body={
              isStaff
                ? 'Add your first book to get started.'
                : 'No books have been added yet.'
            }
            action={
              isStaff && (
                <Button onClick={() => setAdding(true)}>
                  <Plus className="size-4" />
                  Add book
                </Button>
              )
            }
          />
        ) : !rows.length ? (
          <EmptyState
            title="No matching books"
            body="Try a different search or clear the filters."
          />
        ) : (
          <ul className="grid gap-3 p-4 sm:grid-cols-2 sm:p-5 xl:grid-cols-3">
            {shown.map((book) => {
              const available = isStaff ? availableCopies(book) : null
              const title = bookTitle(book)
              const author = bookAuthor(book)

              return (
                <li key={str(book.id)}>
                  <Link
                    to={`/catalog/${str(book.id)}`}
                    className="group flex h-full min-w-0 gap-4 rounded-xl border border-line bg-white p-4 transition duration-200 hover:-translate-y-0.5 hover:border-shelf/40 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-shelf"
                  >
                    <BookSpine
                      title={title}
                      className="h-28 w-[4.5rem] shrink-0 text-3xl shadow-md transition group-hover:shadow-lg"
                    />

                    <div className="flex min-w-0 flex-1 flex-col">
                      <div className="min-w-0 flex-1">
                        <h2 className="line-clamp-2 font-display text-lg font-semibold leading-snug text-ink transition group-hover:text-shelf">
                          {title}
                        </h2>

                        <p className="mt-1 truncate text-sm text-muted">
                          {author || 'Unknown author'}
                        </p>

                        <p className="mt-2 text-xs text-muted">
                          {[
                            str(book[COL.books.publicationYear]),
                            str(val(book, 'bookIsbn')),
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      </div>

                      {available !== null && (
                        <div className="mt-3">
                          {available > 0 ? (
                            <Badge tone="green">
                              {available} of{' '}
                              {str(book[COL.books.totalCopies])} available
                            </Badge>
                          ) : (
                            <Badge tone="red">All on loan</Badge>
                          )}
                        </div>
                      )}

                      <div className="mt-3 flex items-center justify-between border-t border-line pt-2 text-xs text-muted">
                        <span>View book details</span>
                        <span className="text-shelf transition group-hover:translate-x-1">
                          →
                        </span>
                      </div>
                    </div>
                  </Link>
                </li>
              )
            })}
          </ul>
        )}

        <Pager page={page} pages={pages} onPage={setPage} />
      </Card>

      <RecordForm
        open={adding}
        onClose={() => setAdding(false)}
        table="books"
        title="Add book"
        sampleRows={(q.data ?? []).map(({ loans: _loans, ...row }) => row)}
        knownFields={BOOK_KNOWN_FIELDS}
        onSaved={q.reload}
      />
    </>
  )
}
