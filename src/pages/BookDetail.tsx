import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Pencil, Trash2, BookPlus } from 'lucide-react'
import { db } from '../lib/supabase'
import { useAuth } from '../lib/auth'
import { describeError } from '../lib/errors'
import { useToast } from '../lib/toast'
import { must, useQuery } from '../lib/useQuery'
import { availableCopies } from '../lib/loans'
import { COL, bookAuthor, bookTitle, many, str, unresolved, type Row } from '../lib/schema'
import { BookSpine, Button, Card, ConfirmDialog, EmptyState, ErrorState, Spinner, SchemaNotice } from '../components/ui'
import { DetailList } from '../components/DetailList'
import { LoansTable, sortLoans } from '../components/LoansTable'
import { BOOK_KNOWN_FIELDS, RecordForm } from '../components/RecordForm'
import { CheckoutDialog } from '../components/CheckoutDialog'

export function BookDetail() {
  const { id = '' } = useParams()
  const { isStaff, isAdmin } = useAuth()
  const toast = useToast()
  const nav = useNavigate()
  const q = useQuery(async () => must(await db().from('books').select('*, loans(*, readers(*))').eq('id', id).maybeSingle()) as Row | null, [id])
  const [editing, setEditing] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [checkout, setCheckout] = useState(false)

  if (q.loading && !q.data) return <Spinner />
  if (q.error) return <Card><ErrorState error={q.error} onRetry={q.reload} /></Card>
  const book = q.data
  if (!book) return <Card><EmptyState title="Book not found" body="It may have been removed." action={<Link to="/catalog" className="text-shelf hover:underline">Back to catalog</Link>} /></Card>

  const { loans: _loans, ...fields } = book
  const loans = sortLoans(many(book.loans))
  const avail = isStaff ? availableCopies(book) : null

  async function remove() {
    setBusy(true)
    const { error } = await db().from('books').delete().eq('id', id)
    setBusy(false)
    if (error) { toast('error', describeError(error)); return }
    toast('success', 'Book deleted')
    nav('/catalog')
  }

  return (
    <>
      <Link to="/catalog" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" />Catalog</Link>
      <SchemaNotice table="books" missing={unresolved([fields], ['bookTitle'])} />
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <Card className="flex flex-col items-center p-6 text-center">
          <BookSpine title={bookTitle(book)} className="h-48 w-32 text-6xl" />
          <h1 className="mt-5 font-display text-2xl font-semibold">{bookTitle(book)}</h1>
          {bookAuthor(book) && <p className="mt-1 text-muted">{bookAuthor(book)}</p>}
          {avail !== null && <p className="mt-4 text-sm"><span className="font-display text-2xl font-semibold">{avail}</span> <span className="text-muted">of {str(book[COL.books.totalCopies])} available</span></p>}
          {isStaff && (
            <div className="mt-5 flex w-full flex-col gap-2">
              <Button onClick={() => setCheckout(true)} disabled={avail !== null && avail <= 0}><BookPlus className="size-4" />Check out</Button>
              <Button variant="secondary" onClick={() => setEditing(true)}><Pencil className="size-4" />Edit</Button>
              {isAdmin && <Button variant="ghost" className="text-red-700 hover:bg-red-50" onClick={() => setDeleting(true)}><Trash2 className="size-4" />Delete</Button>}
            </div>
          )}
        </Card>
        <div className="space-y-6">
          <Card className="p-6"><h2 className="mb-4 font-medium">Details</h2><DetailList row={fields} /></Card>
          {isStaff && (
            <Card>
              <h2 className="border-b border-line px-5 py-4 font-medium">Loan history</h2>
              {loans.length ? <LoansTable loans={loans} hideBook canReturn onChanged={q.reload} linkReaders /> : <EmptyState title="Never borrowed" body="This book has no loans yet." />}
            </Card>
          )}
        </div>
      </div>
      <RecordForm open={editing} onClose={() => setEditing(false)} table="books" record={fields} title="Edit book" sampleRows={[]} knownFields={BOOK_KNOWN_FIELDS} onSaved={q.reload} />
      <CheckoutDialog open={checkout} onClose={() => setCheckout(false)} onDone={q.reload} bookId={id} />
      <ConfirmDialog open={deleting} onClose={() => setDeleting(false)} busy={busy} danger onConfirm={remove} confirmLabel="Delete book" title="Delete this book?"
        body={<>This permanently removes <strong className="text-ink">{bookTitle(book)}</strong>. Books with loan history may be protected by the database and cannot be deleted.</>} />
    </>
  )
}
