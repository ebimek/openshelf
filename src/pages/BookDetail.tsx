import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  BookOpen,
  BookPlus,
  CheckCircle2,
  Pencil,
  Trash2,
} from 'lucide-react'

import { db } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { describeError } from '../lib/errors'
import { useToast } from '../lib/toast'
import { must, useQuery } from '../lib/useQuery'
import { availableCopies } from '../lib/loans'
import {
  COL,
  bookAuthor,
  bookTitle,
  many,
  str,
  unresolved,
  type Row,
} from '../lib/schema'

import {
  Badge,
  BookSpine,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  SchemaNotice,
  Spinner,
} from '../components/ui'

import { DetailList } from '../components/DetailList'
import { LoansTable, sortLoans } from '../components/LoansTable'
import { BOOK_KNOWN_FIELDS, RecordForm } from '../components/RecordForm'
import { CheckoutDialog } from '../components/CheckoutDialog'

export function BookDetail() {
  const { id = '' } = useParams()
  const { isStaff, isAdmin } = useAuth()
  const toast = useToast()
  const nav = useNavigate()

  const q = useQuery(
    async () =>
      must(
        await db()
          .from('books')
          .select('*, loans(*, readers(*))')
          .eq('id', id)
          .maybeSingle(),
      ) as Row | null,
    [id],
  )

  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [checkout, setCheckout] = useState(false)

  if (q.loading && !q.data) return <Spinner />

  if (q.error) {
    return (
      <Card className="overflow-hidden">
        <ErrorState error={q.error} onRetry={q.reload} />
      </Card>
    )
  }

  const book = q.data

  if (!book) {
    return (
      <Card className="overflow-hidden">
        <EmptyState
          title="Book not found"
          body="This book may have been removed or is no longer available."
          action={
            <Link
              to="/catalog"
              className="text-sm font-medium text-shelf hover:underline"
            >
              Return to catalog
            </Link>
          }
        />
      </Card>
    )
  }

  const { loans: _loans, ...fields } = book
  const loans = sortLoans(many(book.loans))
  const avail = isStaff ? availableCopies(book) : null
  const totalCopies = book[COL.books.totalCopies]

  async function remove() {
    setBusy(true)

    const { error } = await db()
      .from('books')
      .delete()
      .eq('id', id)

    setBusy(false)

    if (error) {
      toast('error', describeError(error))
      return
    }

    toast('success', 'Book deleted')
    nav('/catalog')
  }

  return (
    <>
      <Link
        to="/catalog"
        className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-muted transition hover:text-shelf"
      >
        <ArrowLeft className="size-4" />
        Back to catalog
      </Link>

      <SchemaNotice
        table="books"
        missing={unresolved([fields], ['bookTitle'])}
      />

      <div className="grid items-start gap-6 lg:grid-cols-[300px_minmax(0,1fr)]">

        {/* Book overview */}
        <Card className="overflow-hidden">
          <div className="flex flex-col items-center p-6 text-center sm:p-8">

            <div className="mb-6 rounded-2xl bg-paper p-5">
              <BookSpine
                title={bookTitle(book)}
                className="h-52 w-36 rounded-md text-7xl shadow-xl"
              />
            </div>

            <div className="w-full">
              <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-brass">
                Book information
              </p>

              <h1 className="font-display text-2xl font-semibold leading-tight tracking-tight">
                {bookTitle(book)}
              </h1>

              {bookAuthor(book) && (
                <p className="mt-2 text-sm text-muted">
                  by {bookAuthor(book)}
                </p>
              )}
            </div>

            {/* Availability */}
            {isStaff && avail !== null && (
              <div className="mt-6 w-full rounded-xl border border-line bg-paper/70 p-4">
                <div className="flex items-center justify-center gap-2">
                  {avail > 0 ? (
                    <CheckCircle2 className="size-4 text-emerald-700" />
                  ) : (
                    <BookOpen className="size-4 text-red-600" />
                  )}

                  <span className="text-xs font-semibold uppercase tracking-wide text-muted">
                    Availability
                  </span>
                </div>

                <p className="mt-2 font-display text-3xl font-semibold">
                  {avail}
                </p>

                <p className="mt-1 text-xs text-muted">
                  {avail === 1 ? 'copy available' : 'copies available'}
                  {typeof totalCopies === 'number' && ` out of ${totalCopies}`}
                </p>

                <div className="mt-3">
                  {avail > 0 ? (
                    <Badge tone="green">Available for checkout</Badge>
                  ) : (
                    <Badge tone="red">Currently unavailable</Badge>
                  )}
                </div>
              </div>
            )}

            {/* Staff actions */}
            {isStaff && (
              <div className="mt-6 flex w-full flex-col gap-2">
                <Button
                  className="w-full"
                  onClick={() => setCheckout(true)}
                  disabled={avail !== null && avail <= 0}
                >
                  <BookPlus className="size-4" />
                  Check out this book
                </Button>

                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() => setEditing(true)}
                >
                  <Pencil className="size-4" />
                  Edit book details
                </Button>

                {isAdmin && (
                  <Button
                    variant="ghost"
                    className="w-full text-red-700 hover:bg-red-50"
                    onClick={() => setDeleting(true)}
                  >
                    <Trash2 className="size-4" />
                    Delete book
                  </Button>
                )}
              </div>
            )}
          </div>
        </Card>

        {/* Book details and history */}
        <div className="min-w-0 space-y-6">

          <Card className="overflow-hidden">
            <div className="border-b border-line px-5 py-4 sm:px-6">
              <div className="flex items-center gap-3">
                <div className="grid size-9 place-items-center rounded-lg bg-shelf-50 text-shelf">
                  <BookOpen className="size-4" />
                </div>

                <div>
                  <h2 className="font-display text-lg font-semibold">
                    Book details
                  </h2>
                  <p className="text-xs text-muted">
                    Publication information and catalog record
                  </p>
                </div>
              </div>
            </div>

            <div className="p-5 sm:p-6">
              <DetailList row={fields} />
            </div>
          </Card>

          {isStaff && (
            <Card className="overflow-hidden">
              <div className="flex flex-col gap-2 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
                <div>
                  <h2 className="font-display text-lg font-semibold">
                    Loan history
                  </h2>
                  <p className="mt-0.5 text-xs text-muted">
                    Borrowing records associated with this book
                  </p>
                </div>

                <Badge tone="gray">
                  {loans.length} {loans.length === 1 ? 'record' : 'records'}
                </Badge>
              </div>

              {loans.length > 0 ? (
                <LoansTable
                  loans={loans}
                  hideBook
                  canReturn
                  onChanged={q.reload}
                  linkReaders
                />
              ) : (
                <EmptyState
                  title="No loan history yet"
                  body="When this book is checked out, its borrowing records will appear here."
                  icon={<BookOpen className="size-6" />}
                />
              )}
            </Card>
          )}
        </div>
      </div>

      {/* Existing dialogs and database actions */}
      <RecordForm
        open={editing}
        onClose={() => setEditing(false)}
        table="books"
        record={fields}
        title="Edit book"
        sampleRows={[]}
        knownFields={BOOK_KNOWN_FIELDS}
        onSaved={q.reload}
      />

      <CheckoutDialog
        open={checkout}
        onClose={() => setCheckout(false)}
        onDone={q.reload}
        bookId={id}
      />

      <ConfirmDialog
        open={deleting}
        onClose={() => setDeleting(false)}
        busy={busy}
        danger
        onConfirm={remove}
        confirmLabel="Delete book"
        title="Delete this book?"
        body={
          <>
            This permanently removes{' '}
            <strong className="text-ink">{bookTitle(book)}</strong>.
            Books with loan history may be protected by the database and
            cannot be deleted.
          </>
        }
      />
    </>
  )
}
