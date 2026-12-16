import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, BookPlus, Pencil } from 'lucide-react'
import { db } from '../lib/supabase'
import { must, useQuery } from '../lib/useQuery'
import { COL, loanState, many, readerActive, readerName, str, type Row } from '../lib/schema'
import { Badge, Button, Card, EmptyState, ErrorState, Spinner } from '../components/ui'
import { DetailList } from '../components/DetailList'
import { LoansTable, sortLoans } from '../components/LoansTable'
import { READER_KNOWN_FIELDS, RecordForm } from '../components/RecordForm'
import { CheckoutDialog } from '../components/CheckoutDialog'

export function ReaderDetail() {
  const { id = '' } = useParams()
  const q = useQuery(async () => must(await db().from('readers').select('*, loans(*, books(*))').eq('id', id).maybeSingle()) as Row | null, [id])
  const [editing, setEditing] = useState(false)
  const [checkout, setCheckout] = useState(false)

  if (q.loading && !q.data) return <Spinner />
  if (q.error) return <Card><ErrorState error={q.error} onRetry={q.reload} /></Card>
  const reader = q.data
  if (!reader) return <Card><EmptyState title="Reader not found" action={<Link to="/readers" className="text-shelf hover:underline">Back to readers</Link>} /></Card>

  const { loans: _l, ...fields } = reader
  const loans = sortLoans(many(reader.loans))
  const current = loans.filter((l) => ['active', 'overdue'].includes(loanState(l))).length
  const overdue = loans.filter((l) => loanState(l) === 'overdue').length
  const inactive = readerActive(reader) === false

  return (
    <>
      <Link to="/readers" className="mb-4 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink"><ArrowLeft className="size-4" />Readers</Link>
      <Card className="flex flex-col gap-5 p-6 sm:flex-row sm:items-center">
        <div className="grid size-16 shrink-0 place-items-center rounded-full bg-shelf font-display text-2xl text-white">{readerName(reader).charAt(0).toUpperCase()}</div>
        <div className="min-w-0 flex-1">
          <h1 className="font-display text-2xl font-semibold">{readerName(reader)}</h1>
          <p className="text-muted">{str(reader[COL.readers.email])}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {inactive ? <Badge>Inactive</Badge> : readerActive(reader) && <Badge tone="green">Active</Badge>}
            <Badge tone="blue">{current} on loan</Badge>
            {overdue > 0 && <Badge tone="red">{overdue} overdue</Badge>}
          </div>
        </div>
        <div className="flex gap-2">
          <Button variant="secondary" onClick={() => setEditing(true)}><Pencil className="size-4" />Edit</Button>
          <Button onClick={() => setCheckout(true)} disabled={inactive} title={inactive ? 'Inactive readers cannot borrow' : undefined}><BookPlus className="size-4" />Check out</Button>
        </div>
      </Card>
      <Card className="mt-6 p-6"><h2 className="mb-4 font-medium">Details</h2><DetailList row={fields} /></Card>
      <Card className="mt-6">
        <h2 className="border-b border-line px-5 py-4 font-medium">Loans</h2>
        {loans.length ? <LoansTable loans={loans} hideReader canReturn onChanged={q.reload} /> : <EmptyState title="No loans yet" body="Books this reader borrows will appear here." />}
      </Card>
      <RecordForm open={editing} onClose={() => setEditing(false)} table="readers" record={fields} title="Edit reader" sampleRows={[]} knownFields={READER_KNOWN_FIELDS} onSaved={q.reload} />
      <CheckoutDialog open={checkout} onClose={() => setCheckout(false)} onDone={q.reload} readerId={id} />
    </>
  )
}
