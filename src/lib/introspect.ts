import { SUPABASE_URL, publishableKey, db } from './supabase'
import { SYSTEM_COLUMNS, type Row } from './schema'

export type FieldKind = 'text' | 'textarea' | 'email' | 'number' | 'integer' | 'boolean' | 'date' | 'enum'
export type FieldDef = { name: string; kind: FieldKind; required: boolean; options?: string[] }

type OpenApiProp = { type?: string; format?: string; enum?: string[]; default?: unknown; description?: string }
type OpenApiDef = { properties?: Record<string, OpenApiProp>; required?: string[] }

let specPromise: Promise<Record<string, OpenApiDef> | null> | null = null

/**
 * Reads the PostgREST OpenAPI description (when the project exposes it) so forms reflect real
 * columns, types, enums and NOT NULL rules. Returns null when not available.
 */
export function loadSpec(): Promise<Record<string, OpenApiDef> | null> {
  if (!specPromise) {
    specPromise = (async () => {
      try {
        const { data } = await db().auth.getSession()
        const token = data.session?.access_token ?? publishableKey
        const res = await fetch(`${SUPABASE_URL}/rest/v1/`, {
          headers: { apikey: publishableKey!, Authorization: `Bearer ${token}`, Accept: 'application/openapi+json' },
        })
        if (!res.ok) return null
        const json = await res.json()
        return (json?.definitions as Record<string, OpenApiDef>) ?? null
      } catch {
        return null
      }
    })()
  }
  return specPromise
}

export function resetSpec() {
  specPromise = null
}

function kindFromSpec(name: string, p: OpenApiProp): FieldKind {
  if (p.enum?.length) return 'enum'
  if (name === 'email') return 'email'
  if (p.type === 'boolean') return 'boolean'
  if (p.type === 'integer') return 'integer'
  if (p.type === 'number') return 'number'
  if (p.format === 'date') return 'date'
  if (/description|notes|summary|bio/.test(name)) return 'textarea'
  return 'text'
}

function kindFromValue(name: string, v: unknown): FieldKind {
  if (name === 'email') return 'email'
  if (typeof v === 'boolean') return 'boolean'
  if (typeof v === 'number') return Number.isInteger(v) ? 'integer' : 'number'
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v)) return 'date'
  if (/description|notes|summary|bio/.test(name)) return 'textarea'
  return 'text'
}

/** Editable fields for a table: from the OpenAPI spec if available, otherwise from real rows. */
export async function editableFields(table: string, sampleRows: Row[], known: FieldDef[]): Promise<{ fields: FieldDef[]; source: 'schema' | 'data' | 'known' }> {
  const spec = await loadSpec()
  const def = spec?.[table]
  if (def?.properties) {
    const required = new Set(def.required ?? [])
    const fields = Object.entries(def.properties)
      .filter(([name, p]) => !SYSTEM_COLUMNS.has(name) && !/<fk /.test(p.description ?? '') && !/<pk\/>/.test(p.description ?? ''))
      .map(([name, p]) => ({ name, kind: kindFromSpec(name, p), required: required.has(name) && p.default === undefined, options: p.enum }))
    return { fields, source: 'schema' }
  }
  if (sampleRows.length) {
    const names = new Set<string>()
    sampleRows.forEach((r) => Object.keys(r).forEach((k) => names.add(k)))
    const fields: FieldDef[] = []
    names.forEach((name) => {
      if (SYSTEM_COLUMNS.has(name)) return
      const sample = sampleRows.map((r) => r[name]).find((v) => v !== null && v !== undefined)
      if (sample !== undefined && typeof sample === 'object') return // embedded relation
      const k = known.find((f) => f.name === name)
      fields.push(k ?? { name, kind: kindFromValue(name, sample), required: false })
    })
    return { fields, source: 'data' }
  }
  return { fields: known, source: 'known' }
}
