import { useEffect, useState, type FormEvent } from 'react'
import { db } from '../lib/supabase'
import { describeError } from '../lib/errors'
import { editableFields, type FieldDef } from '../lib/introspect'
import { COL, humanize, str, type Row } from '../lib/schema'
import { useToast } from '../lib/toast'
import {
  Button,
  Field,
  Modal,
  Spinner,
  inputCls,
} from './ui'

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
export function RecordForm({
  open,
  onClose,
  table,
  record,
  sampleRows,
  knownFields,
  title,
  onSaved,
}: Props) {
  const toast = useToast()

  const [fields, setFields] = useState<FieldDef[] | null>(null)
  const [source, setSource] = useState('')
  const [values, setValues] = useState<Record<string, string | boolean>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [saving, setSaving] = useState(false)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [formError, setFormError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return

    let cancelled = false

    setFields(null)
    setSource('')
    setValues({})
    setErrors({})
    setLoadError(null)
    setFormError(null)

    editableFields(
      table,
      record ? [record, ...sampleRows] : sampleRows,
      knownFields,
    )
      .then(({ fields: loadedFields, source: loadedSource }) => {
        if (cancelled) return

        setFields(loadedFields)
        setSource(loadedSource)

        const initialValues: Record<string, string | boolean> = {}

        loadedFields.forEach((field) => {
          const current = record?.[field.name]

          initialValues[field.name] =
            field.kind === 'boolean'
              ? typeof current === 'boolean'
                ? current
                : true
              : str(current)
        })

        setValues(initialValues)
      })
      .catch((err) => {
        if (cancelled) return

        setLoadError(describeError(err))
        setFields([])
      })

    return () => {
      cancelled = true
    }

    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, record?.id, table])

  function validate(): Record<string, unknown> | null {
    const validationErrors: Record<string, string> = {}
    const payload: Record<string, unknown> = {}

    for (const field of fields ?? []) {
      const raw = values[field.name]

      if (field.kind === 'boolean') {
        payload[field.name] = Boolean(raw)
        continue
      }

      const value = String(raw ?? '').trim()

      if (!value) {
        if (
          field.required ||
          (table === 'readers' && field.name === COL.readers.email)
        ) {
          validationErrors[field.name] = 'Required'
        } else {
          payload[field.name] = null
        }

        continue
      }

      if (field.kind === 'email' && !EMAIL_RE.test(value)) {
        validationErrors[field.name] = 'Enter a valid email address'
        continue
      }

      if (field.kind === 'integer' || field.kind === 'number') {
        const number = Number(value)

        if (
          !Number.isFinite(number) ||
          (field.kind === 'integer' && !Number.isInteger(number))
        ) {
          validationErrors[field.name] =
            field.kind === 'integer'
              ? 'Enter a whole number'
              : 'Enter a valid number'
          continue
        }

        if (field.name === COL.books.totalCopies && number < 0) {
          validationErrors[field.name] = 'Cannot be negative'
          continue
        }

        if (
          field.name === COL.books.publicationYear &&
          number > new Date().getFullYear() + 1
        ) {
          validationErrors[field.name] = 'Year is in the future'
          continue
        }

        payload[field.name] = number
        continue
      }

      payload[field.name] = value
    }

    setErrors(validationErrors)

    return Object.keys(validationErrors).length
      ? null
      : payload
  }

  async function submit(e: FormEvent) {
    e.preventDefault()

    if (saving || loadError) return

    const payload = validate()

    if (!payload) return

    setSaving(true)
    setFormError(null)

    try {
      const query = record?.id
        ? db()
            .from(table)
            .update(payload)
            .eq('id', record.id as string)
            .select('*')
            .single()
        : db()
            .from(table)
            .insert(payload)
            .select('*')
            .single()

      const { data, error } = await query

      if (error) {
        setFormError(describeError(error))
        return
      }

      toast('success', record ? 'Changes saved' : 'Record created')
      onSaved(data as Row)
      onClose()
    } catch (err) {
      setFormError(describeError(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      wide
      footer={
        <>
          <Button
            variant="secondary"
            onClick={onClose}
            disabled={saving}
          >
            Cancel
          </Button>

          <Button
            type="submit"
            form="record-form"
            loading={saving}
            disabled={!fields || Boolean(loadError) || saving}
          >
            Save
          </Button>
        </>
      }
    >
      {loadError ? (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
        >
          Unable to load the form fields: {loadError}
        </div>
      ) : !fields ? (
        <Spinner label="Reading table columns…" />
      ) : (
        <form
          id="record-form"
          onSubmit={submit}
          noValidate
          className="grid gap-4 sm:grid-cols-2"
        >
          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 sm:col-span-2"
            >
              {formError}
            </div>
          )}

          {source === 'known' && (
            <p className="rounded-lg bg-brass-50 px-3 py-2 text-xs text-amber-900 sm:col-span-2">
              Only confirmed columns are shown because this table has no
              rows yet and its schema isn't exposed. Additional required
              columns will be reported by the database if missing.
            </p>
          )}

          {fields.map((field) => {
            const id = `f-${field.name}`
            const wide = field.kind === 'textarea'

            const common = {
              id,
              'aria-invalid': Boolean(errors[field.name]) || undefined,
            }

            return (
              <div
                key={field.name}
                className={wide ? 'sm:col-span-2' : ''}
              >
                {field.kind === 'boolean' ? (
                  <label className="mt-6 flex items-center gap-2 text-sm font-medium">
                    <input
                      type="checkbox"
                      id={id}
                      className="size-4 accent-shelf"
                      checked={Boolean(values[field.name])}
                      onChange={(e) =>
                        setValues({
                          ...values,
                          [field.name]: e.target.checked,
                        })
                      }
                    />
                    {humanize(field.name)}
                  </label>
                ) : (
                  <Field
                    label={humanize(field.name)}
                    htmlFor={id}
                    required={field.required}
                    error={errors[field.name]}
                  >
                    {field.kind === 'enum' ? (
                      <select
                        {...common}
                        className={inputCls}
                        value={String(values[field.name] ?? '')}
                        onChange={(e) =>
                          setValues({
                            ...values,
                            [field.name]: e.target.value,
                          })
                        }
                      >
                        <option value="">—</option>
                        {field.options?.map((option) => (
                          <option key={option} value={option}>
                            {option}
                          </option>
                        ))}
                      </select>
                    ) : field.kind === 'textarea' ? (
                      <textarea
                        {...common}
                        rows={3}
                        className={`${inputCls} h-auto py-2`}
                        value={String(values[field.name] ?? '')}
                        onChange={(e) =>
                          setValues({
                            ...values,
                            [field.name]: e.target.value,
                          })
                        }
                      />
                    ) : (
                      <input
                        {...common}
                        className={inputCls}
                        type={
                          field.kind === 'email'
                            ? 'email'
                            : field.kind === 'date'
                              ? 'date'
                              : field.kind === 'integer' ||
                                  field.kind === 'number'
                                ? 'number'
                                : 'text'
                        }
                        min={
                          field.name === COL.books.totalCopies
                            ? 0
                            : undefined
                        }
                        value={String(values[field.name] ?? '')}
                        onChange={(e) =>
                          setValues({
                            ...values,
                            [field.name]: e.target.value,
                          })
                        }
                      />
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
  {
    name: COL.books.totalCopies,
    kind: 'integer',
    required: true,
  },
  {
    name: COL.books.publicationYear,
    kind: 'integer',
    required: false,
  },
]

export const READER_KNOWN_FIELDS: FieldDef[] = [
  {
    name: COL.readers.email,
    kind: 'email',
    required: true,
  },
]
