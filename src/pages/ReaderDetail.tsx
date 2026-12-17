import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  BookOpen,
  BookPlus,
  Clock3,
  Pencil,
  AlertCircle,
} from 'lucide-react'

import { db } from '../lib/supabase'
import { must, useQuery } from '../lib/useQuery'
import {
  COL,
  loanState,
  many,
  readerActive,
  readerName,
  str,
  type Row,
} from '../lib/schema'

import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  Spinner,
} from '../components/ui'

import { DetailList } from '../components/DetailList'
import { LoansTable, sortLoans } from '../components/LoansTable'
import {
  READER_KNOWN_FIELDS,
  RecordForm,
} from '../components/RecordForm'
import { CheckoutDialog } from '../components/CheckoutDialog'

export function ReaderDetail() {
  const { id = '' } = useParams()

  const q = useQuery(
    async () =>
      must(
        await db()
          .from('readers')
          .select('*, loans(*, books(*))')
          .eq('id', id)
          .maybeSingle(),
      ) as Row | null,
    [id],
  )

  const [editing, setEditing] = useState(false)
  const [checkout, setCheckout] = useState(false)

  if (q.loading && !q.data) {
    return <Spinner />
  }

  if (q.error) {
    return (
      <Card>
        <ErrorState error={q.error} onRetry={q.reload} />
      </Card>
    )
  }

  const reader = q.data

  if (!reader) {
    return (
      <Card>
        <EmptyState
          title="Reader not found"
          body="This reader may have been removed or the record may no longer be available."
          action={
            <Link
              to="/readers"
              className="text-sm font-medium text-shelf hover:underline"
            >
              Back to readers
            </Link>
          }
        />
      </Card>
    )
  }

  const { loans: _loans, ...fields } = reader

  const loans = sortLoans(many(reader.loans))

  const current = loans.filter((loan) =>
    ['active', 'overdue'].includes(loanState(loan)),
  ).length

  const overdue = loans.filter(
    (loan) => loanState(loan) === 'overdue',
  ).length

  const returned = loans.filter(
    (loan) => loanState(loan) === 'returned',
  ).length

  const inactive = readerActive(reader) === false
  const name = readerName(reader)

  const stats = [
    {
      label: 'Active loans',
      value: current,
      icon: BookOpen,
      tone: 'normal',
    },
    {
      label: 'Overdue loans',
      value: overdue,
      icon: AlertCircle,
      tone: overdue > 0 ? 'danger' : 'normal',
    },
    {
      label: 'Returned books',
      value: returned,
      icon: Clock3,
      tone: 'normal',
    },
  ] as const

  return (
    <>
      <Link
        to="/readers"
        className="mb-5 inline-flex items-center gap-2 text-sm font-medium text-muted transition hover:text-shelf"
      >
        <ArrowLeft className="size-4" />
        All readers
      </Link>

      {/* Reader profile */}
      <Card className="overflow-hidden">
        <div className="h-1.5 bg-gradient-to-r from-shelf via-shelf-600 to-brass" />

        <div className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:p-7">
          <div className="grid size-16 shrink-0 place-items-center rounded-2xl bg-shelf text-2xl font-semibold text-white shadow-sm">
            {name.charAt(0).toUpperCase()}
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-2xl font-semibold tracking-tight text-ink">
                {name}
              </h1>

              {inactive ? (
                <Badge>Inactive</Badge>
              ) : readerActive(reader) ? (
                <Badge tone="green">Active member</Badge>
              ) : null}
            </div>

            <p className="mt-1 break-all text-sm text-muted">
              {str(reader[COL.readers.email]) || 'No email recorded'}
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              <Badge tone="blue">
                {current} currently borrowed
              </Badge>

              {overdue > 0 && (
                <Badge tone="red">
                  {overdue} overdue
                </Badge>
              )}
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap gap-2">
            <Button
              variant="secondary"
              onClick={() => setEditing(true)}
            >
              <Pencil className="size-4" />
              Edit reader
            </Button>

            <Button
              onClick={() => setCheckout(true)}
              disabled={inactive}
              title={
                inactive
                  ? 'Inactive readers cannot borrow'
                  : undefined
              }
            >
              <BookPlus className="size-4" />
              Check out
            </Button>
          </div>
        </div>
      </Card>

      {/* Borrowing summary */}
      <section className="mt-6">
        <h2 className="mb-3 text-xs font-semibold uppercase tracking-[0.14em] text-muted">
          Borrowing summary
        </h2>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {stats.map(({ label, value, icon: Icon, tone }) => (
            <Card
              key={label}
              className="flex items-center gap-4 p-4 sm:p-5"
            >
              <div
                className={`grid size-10 shrink-0 place-items-center rounded-xl ${
                  tone === 'danger'
                    ? 'bg-red-50 text-red-700'
                    : 'bg-shelf-50 text-shelf'
                }`}
              >
                <Icon className="size-5" />
              </div>

              <div>
                <p className="text-xs font-medium text-muted">
                  {label}
                </p>
                <p
                  className={`mt-0.5 font-display text-2xl font-semibold tabular-nums ${
                    tone === 'danger'
                      ? 'text-red-700'
                      : 'text-ink'
                  }`}
                >
                  {value}
                </p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Reader information */}
      <Card className="mt-6 overflow-hidden">
        <div className="border-b border-line px-5 py-4">
          <h2 className="font-display text-lg font-semibold">
            Reader information
          </h2>
          <p className="mt-0.5 text-xs text-muted">
            Membership details and recorded information
          </p>
        </div>

        <div className="p-5 sm:p-6">
          <DetailList row={fields} />
        </div>
      </Card>

      {/* Borrowing history */}
      <Card className="mt-6 overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-4">
          <div>
            <h2 className="font-display text-lg font-semibold">
              Borrowing history
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              All books borrowed by this reader
            </p>
          </div>

          <Badge>
            {loans.length} {loans.length === 1 ? 'record' : 'records'}
          </Badge>
        </div>

        {loans.length ? (
          <LoansTable
            loans={loans}
            hideReader
            canReturn
            onChanged={q.reload}
          />
        ) : (
          <div className="p-6">
            <EmptyState
              title="No borrowing history"
              body="Books borrowed by this reader will appear here."
            />
          </div>
        )}
      </Card>

      {/* Existing dialogs */}
      <RecordForm
        open={editing}
        onClose={() => setEditing(false)}
        table="readers"
        record={fields}
        title="Edit reader"
        sampleRows={[]}
        knownFields={READER_KNOWN_FIELDS}
        onSaved={q.reload}
      />

      <CheckoutDialog
        open={checkout}
        onClose={() => setCheckout(false)}
        onDone={q.reload}
        readerId={id}
      />
    </>
  )
}
