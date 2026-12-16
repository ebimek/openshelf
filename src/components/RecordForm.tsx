import { useEffect, useState, type FormEvent } from 'react'
import { db } from '../lib/supabase'
import { describeError } from '../lib/errors'
import { editableFields, type FieldDef } from '../lib/introspect'
import { COL, humanize, str, type Row } from '../lib/schema'
import { useToast } from '../lib/toast'
import { Button, Field, Modal, Spinner, inputCls } from './ui'

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

type Props = {
  open: boolean
  onClose: () => void
  table: 'books' | 'readers'
  record?: Row | null
  sampleRows: Row[]
  knownFields: FieldDef[]
  title: string
  onSaved: (row: Row) => void
}

/** Create / edit form whose fields come from the real table columns. */
export function RecordForm({ open, onClose, table, record, sampleRows, knownFields, title, onSaved }: Props) {
  const toast = useToast()
  const [fields, setFields] = useState<FieldDef[] | null>(null)
  const [source, setSource] = useState<string>('')
  const [values, setValues] = useState<Record<string, string | boolean>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setFields(null)
    setFormError(null)
    setErrors({})
    editableFields(table, record ? [record, ...sampleRows] : sampleRows, knownFields).then(({ fields, source }) => {
      setFields(fields)
      setSource(source)
      const v: Record<string, string | boolean> = {}
      fields.forEach((f) => {
        const cur = record?.[f.name]
        v[f.name] = f.kind === 'boolean' ? (typeof cur === 'boolean' ? cur : true) : str(cur)
      })
      setValues(v)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, record?.id, table])

  function validate(): Record<string, unknown> | null {
    const errs: Record<string, string> = {}
    const payload: Record<string, unknown> = {}
    for (const f of fields ?? []) {
      const raw = values[f.name]
      if (f.kind === 'boolean') { payload[f.name] = Boolean(raw); continue }
      const s = String(raw ?? '').trim()
      if (!s) {
        if (f.required || (table === 'readers' && f.name === COL.readers.email)) errs[f.name] = 'Required'
        else payload[f.name] = null
        continue
      }
      if (f.kind === 'email' && !EMAIL_RE.test(s)) { errs[f.name] = 'Enter a valid email address'; continue }
      if (f.kind === 'integer' || f.kind === 'number') {
        const n = Number(s)
        if (!Number.isFinite(n) || (f.kind === 'integer' && !Number.isInteger(n))) { errs[f.name] = 'Enter a whole number'; continue }
        if (f.name === COL.books.totalCopies && n < 0) { errs[f.name] = 'Cannot be negative'; continue }
        if (f.name === COL.books.publicationYear && n > new Date().getFullYear() + 1) { errs[f.name] = 'Year is in the future'; continue }
        payload[f.name] = n
        continue
      }
      payload[f.name] = s
    }
    setErrors(errs)
    return Object.keys(errs).length ? null : payload
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    const payload = validate()
    if (!payload) return
    setSaving(true)
    setFormError(null)
    const q = record?.id
      ? db().from(table).update(payload).eq('id', record.id as string).select('*').single()
      : db().from(table).insert(payload).select('*').single()
    const { data, error } = await q
    setSaving(false)
    if (error) { setFormError(describeError(error)); return }
    toast('success', record ? 'Changes saved' : 'Record created')
    onSaved(data as Row)
    onClose()
  }

  return (
    <Modal open={open} onClose={onClose} title={title} wide
      footer={<><Button variant="secondary" onClick={onClose} disabled={saving}>Cancel</Button><Button type="submit" form="record-form" loading={saving} disabled={!fields}>Save</Button></>}>
      {!fields ? <Spinner label="Reading table columns…" /> : (
        <form id="record-form" onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
          {formError && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2">{formError}</div>}
          {source === 'known' && (
            <p className="rounded-lg bg-brass-50 px-3 py-2 text-xs text-amber-900 sm:col-span-2">
              Only confirmed columns are shown because this table has no rows yet and its schema isn't exposed. Additional required columns will be reported by the database if missing.
            </p>
          )}
          {fields.map((f) => {
            const id = `f-${f.name}`
            const wide = f.kind === 'textarea'
            const common = { id, 'aria-invalid': Boolean(errors[f.name]) || undefined }
            return (
              <div key={f.name} className={wide ? 'sm:col-span-2' : ''}>
                {f.kind === 'boolean' ? (
                  <label className="mt-6 flex items-center gap-2 text-sm font-medium">
                    <input type="checkbox" id={id} className="size-4 accent-shelf" checked={Boolean(values[f.name])} onChange={(e) => setValues({ ...values, [f.name]: e.target.checked })} />
                    {humanize(f.name)}
                  </label>
                ) : (
                  <Field label={humanize(f.name)} htmlFor={id} required={f.required} error={errors[f.name]}>
                    {f.kind === 'enum' ? (
                      <select {...common} className={inputCls} value={String(values[f.name] ?? '')} onChange={(e) => setValues({ ...values, [f.name]: e.target.value })}>
                        <option value="">—</option>
                        {f.options?.map((o) => <option key={o} value={o}>{o}</option>)}
                      </select>
                    ) : f.kind === 'textarea' ? (
                      <textarea {...common} rows={3} className={`${inputCls} h-auto py-2`} value={String(values[f.name] ?? '')} onChange={(e) => setValues({ ...values, [f.name]: e.target.value })} />
                    ) : (
                      <input {...common} className={inputCls}
                        type={f.kind === 'email' ? 'email' : f.kind === 'date' ? 'date' : f.kind === 'integer' || f.kind === 'number' ? 'number' : 'text'}
                        min={f.name === COL.books.totalCopies ? 0 : undefined}
                        value={String(values[f.name] ?? '')} onChange={(e) => setValues({ ...values, [f.name]: e.target.value })} />
                    )}
                  </Field>
                )}
              </div>
            )
          })}
        </form>
      )}
    </Modal>
  )
}

export const BOOK_KNOWN_FIELDS: FieldDef[] = [
  { name: COL.books.totalCopies, kind: 'integer', required: true },
  { name: COL.books.publicationYear, kind: 'integer', required: false },
]
export const READER_KNOWN_FIELDS: FieldDef[] = [{ name: COL.readers.email, kind: 'email', required: true }]
