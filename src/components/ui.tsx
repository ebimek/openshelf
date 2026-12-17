import {
  useEffect,
  useRef,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
} from 'react'

import {
  AlertTriangle,
  Inbox,
  Loader2,
  RotateCw,
  Search,
  X,
} from 'lucide-react'

import { describeError } from '../lib/errors'

/* -------------------------------------------------------
   BUTTONS
------------------------------------------------------- */

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  loading?: boolean
  size?: 'sm' | 'md'
}

export function Button({
  variant = 'primary',
  loading,
  size = 'md',
  className = '',
  children,
  disabled,
  ...rest
}: BtnProps) {
  const variants = {
    primary:
      'bg-shelf text-white shadow-sm hover:bg-shelf-600 hover:shadow-md active:translate-y-px',

    secondary:
      'border border-line bg-white text-ink hover:border-shelf/30 hover:bg-paper',

    ghost:
      'text-ink hover:bg-ink/5',

    danger:
      'bg-red-600 text-white shadow-sm hover:bg-red-700 hover:shadow-md active:translate-y-px',
  }

  const sizes = {
    sm: 'min-h-8 px-3 text-[13px]',
    md: 'min-h-10 px-4 text-sm',
  }

  return (
    <button
      {...rest}
      disabled={disabled || loading}
      className={`
        inline-flex items-center justify-center gap-2
        rounded-lg font-medium
        transition-all duration-200
        focus-visible:outline-2
        focus-visible:outline-offset-2
        focus-visible:outline-shelf
        disabled:cursor-not-allowed
        disabled:opacity-50
        disabled:shadow-none
        ${variants[variant]}
        ${sizes[size]}
        ${className}
      `}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  )
}

/* -------------------------------------------------------
   CARDS
------------------------------------------------------- */

export function Card({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={`
        rounded-2xl border border-line
        bg-card shadow-sm
        ${className}
      `}
    >
      {children}
    </div>
  )
}

/* -------------------------------------------------------
   PAGE HEADERS
------------------------------------------------------- */

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string
  subtitle?: string
  actions?: ReactNode
}) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
          {title}
        </h1>

        {subtitle && (
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">
            {subtitle}
          </p>
        )}
      </div>

      {actions && (
        <div className="flex flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  )
}

/* -------------------------------------------------------
   BADGES
------------------------------------------------------- */

const tones = {
  green:
    'bg-emerald-50 text-emerald-800 ring-emerald-200',

  red:
    'bg-red-50 text-red-700 ring-red-200',

  amber:
    'bg-brass-50 text-amber-800 ring-amber-200',

  gray:
    'bg-stone-100 text-stone-700 ring-stone-200',

  blue:
    'bg-sky-50 text-sky-800 ring-sky-200',
}

export function Badge({
  tone = 'gray',
  children,
}: {
  tone?: keyof typeof tones
  children: ReactNode
}) {
  return (
    <span
      className={`
        inline-flex items-center gap-1
        rounded-full px-2.5 py-1
        text-xs font-medium
        ring-1 ring-inset
        ${tones[tone]}
      `}
    >
      {children}
    </span>
  )
}

export function LoanBadge({
  state,
  days,
}: {
  state: string
  days?: number
}) {
  if (state === 'overdue') {
    return (
      <Badge tone="red">
        Overdue{days ? ` · ${days}d` : ''}
      </Badge>
    )
  }

  if (state === 'active') {
    return <Badge tone="blue">On loan</Badge>
  }

  if (state === 'returned') {
    return <Badge tone="green">Returned</Badge>
  }

  return <Badge>{state}</Badge>
}

/* -------------------------------------------------------
   SEARCH INPUT
------------------------------------------------------- */

export function SearchInput(
  props: InputHTMLAttributes<HTMLInputElement>,
) {
  return (
    <label className="relative block w-full sm:max-w-sm">
      <span className="sr-only">Search</span>

      <Search
        className="
          pointer-events-none absolute left-3 top-1/2
          size-4 -translate-y-1/2 text-muted
        "
      />

      <input
        type="search"
        {...props}
        className={`
          h-10 w-full rounded-lg
          border border-line bg-white
          pl-9 pr-3 text-sm
          transition
          placeholder:text-muted
          hover:border-shelf/40
          focus:border-shelf
          focus:outline-none
          focus:ring-2 focus:ring-shelf/10
          ${props.className ?? ''}
        `}
      />
    </label>
  )
}

/* -------------------------------------------------------
   LOADING INDICATOR
------------------------------------------------------- */

export function Spinner({
  label = 'Loading…',
}: {
  label?: string
}) {
  return (
    <div
      className="flex items-center justify-center gap-3 py-16 text-sm text-muted"
      role="status"
    >
      <Loader2 className="size-5 animate-spin text-shelf" />
      {label}
    </div>
  )
}

/* -------------------------------------------------------
   TABLE SKELETON
------------------------------------------------------- */

export function TableSkeleton({
  rows = 6,
}: {
  rows?: number
}) {
  return (
    <div
      className="space-y-4 p-5"
      role="status"
      aria-label="Loading"
    >
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-4"
        >
          <div className="skeleton h-10 w-9" />
          <div className="skeleton h-4 flex-1" />
          <div className="skeleton h-4 w-24" />
          <div className="skeleton h-6 w-16" />
        </div>
      ))}
    </div>
  )
}

/* -------------------------------------------------------
   EMPTY STATES
------------------------------------------------------- */

export function EmptyState({
  title,
  body,
  action,
  icon,
}: {
  title: string
  body?: string
  action?: ReactNode
  icon?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center px-6 py-16 text-center">
      <div
        className="
          mb-4 grid size-14 place-items-center
          rounded-2xl border border-shelf/10
          bg-shelf-50 text-shelf
        "
      >
        {icon ?? <Inbox className="size-6" />}
      </div>

      <h3 className="font-display text-lg font-semibold">
        {title}
      </h3>

      {body && (
        <p className="mt-2 max-w-sm text-sm leading-relaxed text-muted">
          {body}
        </p>
      )}

      {action && (
        <div className="mt-5">
          {action}
        </div>
      )}
    </div>
  )
}

/* -------------------------------------------------------
   ERROR STATES
------------------------------------------------------- */

export function ErrorState({
  error,
  onRetry,
}: {
  error: unknown
  onRetry?: () => void
}) {
  return (
    <div
      className="flex flex-col items-center px-6 py-14 text-center"
      role="alert"
    >
      <div
        className="
          mb-4 grid size-14 place-items-center
          rounded-2xl bg-red-50 text-red-600
        "
      >
        <AlertTriangle className="size-6" />
      </div>

      <h3 className="font-display text-lg font-semibold">
        Couldn't load this data
      </h3>

      <p className="mt-2 max-w-md text-sm leading-relaxed text-muted">
        {describeError(error)}
      </p>

      {onRetry && (
        <Button
          variant="secondary"
          className="mt-5"
          onClick={onRetry}
        >
          <RotateCw className="size-4" />
          Try again
        </Button>
      )}
    </div>
  )
}

/* -------------------------------------------------------
   MODAL
------------------------------------------------------- */

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  wide,
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return

    const prev = document.activeElement as HTMLElement | null

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }

    document.addEventListener('keydown', onKey)

    const t = setTimeout(() => {
      ref.current
        ?.querySelector<HTMLElement>(
          'input,select,textarea,button:not([data-close])',
        )
        ?.focus()
    }, 30)

    return () => {
      document.removeEventListener('keydown', onKey)
      clearTimeout(t)
      prev?.focus()
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div
      className="
        fade-in fixed inset-0 z-50
        flex items-end justify-center
        bg-ink/40 p-0 backdrop-blur-[3px]
        sm:items-center sm:p-4
      "
      onMouseDown={(e) =>
        e.target === e.currentTarget && onClose()
      }
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`
          flex max-h-[92vh] w-full flex-col
          rounded-t-2xl bg-white shadow-2xl
          sm:rounded-2xl
          ${wide ? 'sm:max-w-2xl' : 'sm:max-w-lg'}
        `}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="font-display text-lg font-semibold">
            {title}
          </h2>

          <button
            data-close
            className="
              rounded-lg p-2 text-muted
              transition hover:bg-paper hover:text-ink
            "
            onClick={onClose}
            aria-label="Close"
          >
            <X className="size-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-5 py-5">
          {children}
        </div>

        {footer && (
          <div className="flex justify-end gap-2 border-t border-line px-5 py-4">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}

/* -------------------------------------------------------
   CONFIRMATION DIALOG
------------------------------------------------------- */

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  danger,
  busy,
  onConfirm,
  onClose,
}: {
  open: boolean
  title: string
  body: ReactNode
  confirmLabel: string
  danger?: boolean
  busy?: boolean
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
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
            variant={danger ? 'danger' : 'primary'}
            loading={busy}
            onClick={onConfirm}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="text-sm leading-relaxed text-muted">
        {body}
      </div>
    </Modal>
  )
}

/* -------------------------------------------------------
   FORM FIELD
------------------------------------------------------- */

export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  children,
}: {
  label: string
  htmlFor: string
  hint?: string
  error?: string
  required?: boolean
  children: ReactNode
}) {
  return (
    <div>
      <label
        htmlFor={htmlFor}
        className="mb-2 block text-sm font-medium"
      >
        {label}

        {required && (
          <span className="ml-1 text-red-600">*</span>
        )}
      </label>

      {children}

      {error ? (
        <p className="mt-1.5 text-xs text-red-600">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-muted">
          {hint}
        </p>
      ) : null}
    </div>
  )
}

/* -------------------------------------------------------
   SHARED INPUT CLASS
------------------------------------------------------- */

export const inputCls = `
  h-10 w-full rounded-lg
  border border-line bg-white px-3
  text-sm transition
  placeholder:text-muted
  hover:border-shelf/40
  focus:border-shelf
  focus:outline-none
  focus:ring-2 focus:ring-shelf/10
  aria-[invalid=true]:border-red-400
  aria-[invalid=true]:focus:ring-red-100
`

/* -------------------------------------------------------
   TABS
------------------------------------------------------- */

export function Tabs<T extends string>({
  value,
  onChange,
  items,
}: {
  value: T
  onChange: (v: T) => void
  items: {
    value: T
    label: string
    count?: number
  }[]
}) {
  return (
    <div
      role="tablist"
      className="
        flex gap-1 overflow-x-auto
        rounded-xl border border-line
        bg-paper/80 p-1
      "
    >
      {items.map((it) => (
        <button
          key={it.value}
          type="button"
          role="tab"
          aria-selected={value === it.value}
          onClick={() => onChange(it.value)}
          className={`
            whitespace-nowrap rounded-lg px-3 py-2
            text-sm font-medium transition-all
            ${
              value === it.value
                ? 'bg-white text-shelf shadow-sm'
                : 'text-muted hover:bg-white/60 hover:text-ink'
            }
          `}
        >
          {it.label}

          {it.count !== undefined && (
            <span className="ml-1.5 text-xs text-muted">
              {it.count}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}

/* -------------------------------------------------------
   PAGINATION
------------------------------------------------------- */

export function Pager({
  page,
  pages,
  onPage,
}: {
  page: number
  pages: number
  onPage: (p: number) => void
}) {
  if (pages <= 1) return null

  return (
    <div
      className="
        flex flex-col gap-3 border-t border-line
        px-5 py-4 text-sm text-muted
        sm:flex-row sm:items-center sm:justify-between
      "
    >
      <span>
        Page {page + 1} of {pages}
      </span>

      <div className="flex gap-2">
        <Button
          size="sm"
          variant="secondary"
          disabled={page === 0}
          onClick={() => onPage(page - 1)}
        >
          Previous
        </Button>

        <Button
          size="sm"
          variant="secondary"
          disabled={page >= pages - 1}
          onClick={() => onPage(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  )
}

/* -------------------------------------------------------
   BOOK SPINE
------------------------------------------------------- */

export function BookSpine({
  title,
  className = '',
}: {
  title: string
  className?: string
}) {
  const palette = [
    '#1f4d3a',
    '#7a3b2e',
    '#2f4a6d',
    '#8a6a2f',
    '#4b3b63',
    '#2e5f62',
  ]

  let h = 0

  for (const c of title) {
    h = (h * 31 + c.charCodeAt(0)) >>> 0
  }

  const bg = palette[h % palette.length]

  return (
    <div
      className={`
        grid shrink-0 place-items-center
        rounded-[4px] font-display text-white
        shadow-[inset_-4px_0_0_rgba(0,0,0,.18),0_5px_12px_rgba(0,0,0,.12)]
        ${className}
      `}
      style={{ background: bg }}
      aria-hidden
    >
      {title.trim().charAt(0).toUpperCase() || '?'}
    </div>
  )
}

/* -------------------------------------------------------
   DATABASE SCHEMA NOTICE
------------------------------------------------------- */

/** Visible warning when discovered rows don't contain a column the UI needs. */

export function SchemaNotice({
  table,
  missing,
}: {
  table: string
  missing: {
    field: string
    tried: readonly string[]
  }[]
}) {
  if (!missing.length) return null

  return (
    <div
      role="alert"
      className="
        mb-4 rounded-xl border border-amber-300
        bg-brass-50 px-4 py-3 text-sm text-amber-900
      "
    >
      <p className="font-medium">
        Schema discovery: some fields on{' '}
        <code>{table}</code> could not be matched to a column.
      </p>

      <ul className="mt-2 list-disc space-y-1 pl-5">
        {missing.map((m) => (
          <li key={m.field}>
            {m.field} — looked for{' '}
            {m.tried.map((t) => (
              <code
                key={t}
                className="mx-0.5 rounded bg-white/60 px-1"
              >
                {t}
              </code>
            ))}
          </li>
        ))}
      </ul>

      <p className="mt-2 text-xs">
        Those values are left blank rather than guessed.
        Share the real column names to map them.
      </p>
    </div>
  )
}
