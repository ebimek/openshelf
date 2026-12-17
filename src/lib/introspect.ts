import { SUPABASE_URL, publishableKey, db } from './supabase'
import { SYSTEM_COLUMNS, type Row } from './schema'

export type FieldKind =
  | 'text'
  | 'textarea'
  | 'email'
  | 'number'
  | 'integer'
  | 'boolean'
  | 'date'
  | 'enum'

export type FieldDef = {
  name: string
  kind: FieldKind
  required: boolean
  options?: string[]
}

type OpenApiProp = {
  type?: string
  format?: string
  enum?: string[]
  default?: unknown
  description?: string
}

type OpenApiDef = {
  properties?: Record<string, OpenApiProp>
  required?: string[]
}

let specPromise: Promise<Record<string, OpenApiDef> | null> | null = null
let specVersion = 0

const NEVER_EDITABLE_COLUMNS = new Set([
  'role',
  'status',
  'checked_out_by',
  'returned_to',
  'profile_id',
])

/**
 * Reads the PostgREST OpenAPI description when available.
 * Results from an earlier authentication session are discarded.
 */
export function loadSpec(): Promise<Record<string, OpenApiDef> | null> {
  if (!specPromise) {
    const version = specVersion

    specPromise = (async () => {
      try {
        const { data, error } = await db().auth.getSession()

        if (error || version !== specVersion) return null

        const token = data.session?.access_token ?? publishableKey

        const res = await fetch(`${SUPABASE_URL}/rest/v1/`, {
          headers: {
            apikey: publishableKey!,
            Authorization: `Bearer ${token}`,
            Accept: 'application/openapi+json',
          },
        })

        if (!res.ok || version !== specVersion) return null

        const json = await res.json()

        if (version !== specVersion) return null

        return (json?.definitions as Record<string, OpenApiDef>) ?? null
      } catch {
        return null
      }
    })()
  }

  return specPromise
}

/** Invalidates cached schema information, including in-flight requests. */
export function resetSpec() {
  specVersion++
  specPromise = null
}

function isProtectedColumn(name: string): boolean {
  return SYSTEM_COLUMNS.has(name) || NEVER_EDITABLE_COLUMNS.has(name)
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

/** Editable fields for a table, discovered from the schema or actual rows. */
export async function editableFields(
  table: string,
  sampleRows: Row[],
  known: FieldDef[],
): Promise<{
  fields: FieldDef[]
  source: 'schema' | 'data' | 'known'
}> {
  const spec = await loadSpec()
  const def = spec?.[table]

  if (def?.properties) {
    const required = new Set(def.required ?? [])

    const fields = Object.entries(def.properties)
      .filter(([name, p]) => {
        if (isProtectedColumn(name)) return false
        if (/<fk /.test(p.description ?? '')) return false
        if (/<pk\/>/.test(p.description ?? '')) return false
        return true
      })
      .map(([name, p]) => ({
        name,
        kind: kindFromSpec(name, p),
        required: required.has(name) && p.default === undefined,
        options: p.enum,
      }))

    return { fields, source: 'schema' }
  }

  if (sampleRows.length) {
    const names = new Set<string>()

    sampleRows.forEach((row) => {
      Object.keys(row).forEach((name) => names.add(name))
    })

    const fields: FieldDef[] = []

    names.forEach((name) => {
      if (isProtectedColumn(name)) return

      const sample = sampleRows
        .map((row) => row[name])
        .find((value) => value !== null && value !== undefined)

      if (sample !== undefined && typeof sample === 'object') return

      const knownField = known.find((field) => field.name === name)

      fields.push(
        knownField ?? {
          name,
          kind: kindFromValue(name, sample),
          required: false,
        },
      )
    })

    return { fields, source: 'data' }
  }

  return {
    fields: known.filter((field) => !isProtectedColumn(field.name)),
    source: 'known',
  }
}
