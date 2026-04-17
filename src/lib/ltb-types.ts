// ── LTB Pulse types & shared constants ───────────────────────────────────────

export type LtbRole          = 'landlord' | 'tenant'
export type LtbStatus        = 'waiting' | 'scheduled' | 'resolved'
export type LtbHearingFormat = 'video' | 'phone' | 'in-person'
export type LtbOutcome       = 'in-favor' | 'against' | 'settled'

export interface LtbSubmission {
  id:               string
  role:             LtbRole
  application_type: string
  region:           string
  filed_date:       string
  status:           LtbStatus
  hearing_date:     string | null
  hearing_format:   LtbHearingFormat | null
  outcome:          LtbOutcome | null
  update_code:      string
  ltb_file_number:  string | null
  // email is intentionally omitted — never returned to the browser
  created_at:       string
}

// ── Application types ─────────────────────────────────────────────────────────

export const LANDLORD_APP_TYPES = [
  { code: 'L1',  label: 'L1 — Non-payment of rent / eviction' },
  { code: 'L2',  label: 'L2 — Eviction for other reasons' },
  { code: 'L3',  label: 'L3 — Tenant gave notice to end tenancy' },
  { code: 'L9',  label: 'L9 — Collect unpaid rent (no eviction)' },
  { code: 'L10', label: 'L10 — Former tenant owes money' },
] as const

export const TENANT_APP_TYPES = [
  { code: 'T1', label: 'T1 — Illegal charges' },
  { code: 'T2', label: 'T2 — Tenant rights / harassment / lockout' },
  { code: 'T3', label: 'T3 — Rent reduction' },
  { code: 'T5', label: 'T5 — Illegal entry' },
  { code: 'T6', label: 'T6 — Maintenance issues' },
  { code: 'T8', label: 'T8 — Former tenant application' },
] as const

export const ALL_APP_TYPES = [...LANDLORD_APP_TYPES, ...TENANT_APP_TYPES]

// ── Regions ───────────────────────────────────────────────────────────────────

export const REGIONS = [
  'Toronto',
  'Hamilton',
  'Mississauga / Brampton',
  'Ottawa',
  'London',
  'Thunder Bay',
  'Windsor',
  'Kingston',
  'Sudbury',
  'Barrie',
  'Other',
] as const

export type Region = typeof REGIONS[number]

// ── Helpers ───────────────────────────────────────────────────────────────────

/** Generate a unique update code like LTB-R4KTX2 */
export function generateUpdateCode(): string {
  // Excludes visually confusing chars: 0/O, 1/I/L
  const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
  const code = Array.from(
    { length: 6 },
    () => chars[Math.floor(Math.random() * chars.length)]
  ).join('')
  return `LTB-${code}`
}

/** Days between filing and hearing (or today if still waiting). */
export function waitDays(sub: Pick<LtbSubmission, 'filed_date' | 'status' | 'hearing_date'>): number {
  const filed = new Date(sub.filed_date)
  const end   = sub.hearing_date ? new Date(sub.hearing_date) : new Date()
  return Math.max(0, Math.round((end.getTime() - filed.getTime()) / 86_400_000))
}

/** Median of an array of numbers, or null if empty. */
export function median(nums: number[]): number | null {
  if (!nums.length) return null
  const sorted = [...nums].sort((a, b) => a - b)
  const mid    = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 1
    ? sorted[mid]
    : Math.round((sorted[mid - 1] + sorted[mid]) / 2)
}

/** Short display label for an application type code. */
export function appTypeLabel(code: string): string {
  return ALL_APP_TYPES.find(t => t.code === code)?.label ?? code
}

/** Format a date string (YYYY-MM-DD) to "Jan 12, 2025". */
export function fmtDate(iso: string): string {
  return new Date(iso + 'T12:00:00').toLocaleDateString('en-CA', {
    year: 'numeric', month: 'short', day: 'numeric',
  })
}
