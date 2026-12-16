import { fmtDate, humanize, str, type Row } from '../lib/schema'

/** Shows every scalar column actually present on the row — nothing assumed. */
export function DetailList({ row, skip = [] }: { row: Row; skip?: string[] }) {
  const entries = Object.entries(row).filter(([k, v]) => k !== 'id' && !skip.includes(k) && (v === null || typeof v !== 'object' || Array.isArray(v) && v.every((x) => typeof x !== 'object')))
  return (
    <dl className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
      {entries.map(([k, v]) => (
        <div key={k}>
          <dt className="text-xs uppercase tracking-wide text-muted">{humanize(k)}</dt>
          <dd className="mt-0.5 break-words text-sm">{typeof v === 'boolean' ? (v ? 'Yes' : 'No') : typeof v === 'string' && /^\d{4}-\d{2}-\d{2}(T|$)/.test(v) ? fmtDate(v) : str(v) || '—'}</dd>
        </div>
      ))}
    </dl>
  )
}
