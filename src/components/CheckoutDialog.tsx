import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { db } from '../lib/supabase'
import { describeError } from '../lib/errors'
import { must } from '../lib/useQuery'
import { useToast } from '../lib/toast'
import {
  COL,
  LOAN_ACTIVE,
  addDaysISO,
  bookAuthor,
  bookTitle,
  many,
  matches,
  readerActive,
  readerName,
  str,
  todayISO,
  type Row,
} from '../lib/schema'
import {
  Button,
  Field,
  Modal,
  Spinner,
  inputCls,
  ErrorState,
} from './ui'

type Props = {
  open: boolean
  onClose: () => void
  onDone: () => void
  bookId?: string
  readerId?: string
}

/** Checkout through the checkout_book RPC — the database enforces staff role, availability and reader status. */
export function CheckoutDialog({
  open,
  onClose,
  onDone,
  bookId,
  readerId,
}: Props) {
  const toast = useToast()

  const [books, setBooks] = useState<Row[] | null>(null)
  const [readers, setReaders] = useState<Row[] | null>(null)
  const [loadError, setLoadError] = useState<unknown>(null)

  const [book, setBook] = useState(bookId ?? '')
  const [reader, setReader] = useState(readerId ?? '')
  const [due, setDue] = useState(addDaysISO(14))

  const [bq, setBq] = useState('')
  const [rq, setRq] = useState('')

  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return

    let cancelled = false

    setBooks(null)
    setReaders(null)
    setBook(bookId ?? '')
    setReader(readerId ?? '')
    setDue(addDaysISO(14))
    setBq('')
    setRq('')
    setError(null)
    setLoadError(null)

    Promise.all([
      db().from('books').select('*, loans(status)').then(must),
      db().from('readers').select('*').then(must),
    ])
      .then(([b, r]) => {
        if (cancelled) return
        setBooks(b as Row[])
        setReaders(r as Row[])
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err)
      })

    return () => {
      cancelled = true
    }
  }, [open, bookId, readerId])

  const available = (b: Row) => {
    const total = Number(b[COL.books.totalCopies] ?? 0)
    const out = many(b.loans).filter(
      (loan) => loan.status === LOAN_ACTIVE,
    ).length

    return total - out
  }

  const bookList = useMemo(
    () =>
      (books ?? [])
        .filter((b) => matches(b, bq))
        .sort((a, b) =>
          bookTitle(a).localeCompare(bookTitle(b)),
        ),
    [books, bq],
  )

  const readerList = useMemo(
    () =>
      (readers ?? [])
        .filter((r) => matches(r, rq))
        .sort((a, b) =>
          readerName(a).localeCompare(readerName(b)),
        ),
    [readers, rq],
  )

  const selectedBook = books?.find((b) => b.id === book)

  async function submit(e: FormEvent) {
    e.preventDefault()

    if (busy) return

    if (!book || !reader) {
      setError('Choose a book and a reader.')
      return
    }

    if (!due || due < todayISO()) {
      setError('Due date cannot be in the past.')
      return
    }

    setBusy(true)
    setError(null)

    try {
      const { error: rpcError } = await db().rpc('checkout_book', {
        p_book_id: book,
        p_reader_id: reader,
        p_due_at: due,
      })

      if (rpcError) {
        setError(describeError(rpcError))
        return
      }

      toast('success', 'Book checked out')
      onDone()
      onClose()
    } catch (err) {
      setError(describeError(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Check out a book"
      wide
      footer={
        <>
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={busy}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            form="checkout-form"
            loading={busy}
            disabled={!books || !readers || Boolean(loadError) || busy}
          >
            Check out
          </Button>
        </>
      }
    >
      {loadError ? (
        <ErrorState error={loadError} />
      ) : !books || !readers ? (
        <Spinner />
      ) : (
        <form
          id="checkout-form"
          onSubmit={submit}
          className="space-y-5"
        >
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <Field label="Book" htmlFor="co-book" required>
            <input
              className={`${inputCls} mb-2`}
              placeholder="Filter books…"
              value={bq}
              onChange={(e) => setBq(e.target.value)}
              aria-label="Filter books"
            />

            <select
              id="co-book"
              className={inputCls}
              value={book}
              onChange={(e) => setBook(e.target.value)}
              required
            >
              <option value="">Select a book</option>

              {bookList.map((b) => {
                const count = available(b)

                return (
                  <option
                    key={str(b.id)}
                    value={str(b.id)}
                    disabled={count <= 0}
                  >
                    {bookTitle(b)}
                    {bookAuthor(b) ? ` — ${bookAuthor(b)}` : ''}
                    {' '}
                    ({count > 0 ? `${count} available` : 'none available'})
                  </option>
                )
              })}
            </select>
          </Field>

          {selectedBook && available(selectedBook) <= 0 && (
            <p className="text-sm text-red-700">
              No copies of this book are currently available.
            </p>
          )}

          <Field label="Reader" htmlFor="co-reader" required>
            <input
              className={`${inputCls} mb-2`}
              placeholder="Filter readers…"
              value={rq}
              onChange={(e) => setRq(e.target.value)}
              aria-label="Filter readers"
            />

            <select
              id="co-reader"
              className={inputCls}
              value={reader}
              onChange={(e) => setReader(e.target.value)}
              required
            >
              <option value="">Select a reader</option>

              {readerList.map((r) => (
                <option
                  key={str(r.id)}
                  value={str(r.id)}
                  disabled={readerActive(r) === false}
                >
                  {readerName(r)}
                  {r[COL.readers.email]
                    ? ` · ${str(r[COL.readers.email])}`
                    : ''}
                  {readerActive(r) === false ? ' (inactive)' : ''}
                </option>
              ))}
            </select>
          </Field>

          <Field
            label="Due date"
            htmlFor="co-due"
            required
            hint="Defaults to 14 days from today."
          >
            <input
              id="co-due"
              type="date"
              className={inputCls}
              min={todayISO()}
              value={due}
              onChange={(e) => setDue(e.target.value)}
              required
            />
          </Field>
        </form>
      )}
    </Modal>
  )
}
