import { useState } from 'react'
import { Undo2 } from 'lucide-react'
import { db } from '../lib/supabase'
import { describeError } from '../lib/errors'
import { useToast } from '../lib/toast'
import { bookTitle, one, readerName, type Row } from '../lib/schema'
import { Button, ConfirmDialog } from './ui'

/** Return through the return_book RPC, which rejects non-active loans (no duplicate returns). */
export function ReturnButton({ loan, onDone }: { loan: Row; onDone: () => void }) {
  const toast = useToast()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  async function confirm() {
    setBusy(true)
    const { error } = await db().rpc('return_book', { p_loan_id: loan.id })
    setBusy(false)
    if (error) { toast('error', describeError(error)); return }
    setOpen(false)
    toast('success', 'Book returned')
    onDone()
  }
  return (
    <>
      <Button size="sm" variant="secondary" onClick={() => setOpen(true)}><Undo2 className="size-3.5" />Return</Button>
      <ConfirmDialog open={open} onClose={() => setOpen(false)} busy={busy} onConfirm={confirm} confirmLabel="Mark returned" title="Return this book?"
        body={<>Record the return of <strong className="text-ink">{bookTitle(one(loan.books))}</strong> from <strong className="text-ink">{readerName(one(loan.readers))}</strong>.</>} />
    </>
  )
}
