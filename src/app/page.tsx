import { createClient } from '@supabase/supabase-js'
import Link from 'next/link'
import { LtbSubmission, ALL_APP_TYPES, REGIONS, waitDays, median, fmtDate } from '@/lib/ltb-types'

export const dynamic = 'force-dynamic'

function getClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) return null
  return createClient(url, key)
}

interface Stats {
  total: number
  medianAll: number | null
  medianLandlord: number | null
  medianTenant: number | null
}

async function getStats(): Promise<Stats> {
  const sb = getClient()
  if (!sb) return { total: 0, medianAll: null, medianLandlord: null, medianTenant: null }
  const { data } = await sb.from('ltb_submissions').select('role,filed_date,hearing_date')
  if (!data?.length) return { total: 0, medianAll: null, medianLandlord: null, medianTenant: null }
  const withHearing = data.filter(s => s.hearing_date)
  const days = (s: { filed_date: string; hearing_date: string }) =>
    Math.round((new Date(s.hearing_date).getTime() - new Date(s.filed_date).getTime()) / 86_400_000)
  return {
    total:          data.length,
    medianAll:      median(withHearing.map(days)),
    medianLandlord: median(withHearing.filter(s => s.role === 'landlord').map(days)),
    medianTenant:   median(withHearing.filter(s => s.role === 'tenant').map(days)),
  }
}

async function getSubmissions(role?: string, appType?: string, region?: string): Promise<LtbSubmission[]> {
  const sb = getClient()
  if (!sb) return []
  let q = sb
    .from('ltb_submissions')
    .select('id,role,application_type,region,filed_date,status,hearing_date,hearing_format,outcome,update_code,ltb_file_number,created_at')
    .order('created_at', { ascending: false })
    .limit(100)
  if (role)    q = q.eq('role', role)
  if (appType) q = q.eq('application_type', appType)
  if (region)  q = q.eq('region', region)
  const { data } = await q
  return (data ?? []) as LtbSubmission[]
}

function waitColor(days: number, status: string) {
  if (status === 'waiting') return 'text-gray-600 bg-gray-100'
  if (days <= 90)  return 'text-green-700 bg-green-50'
  if (days <= 180) return 'text-yellow-700 bg-yellow-50'
  if (days <= 365) return 'text-orange-700 bg-orange-50'
  return 'text-red-700 bg-red-50'
}

// ── Components ────────────────────────────────────────────────────────────────

function Nav() {
  return (
    <nav className="fixed top-0 inset-x-0 z-50 bg-white border-b border-gray-200">
      <div className="max-w-6xl mx-auto px-5 h-14 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-brand font-bold text-lg tracking-tight">LTB Pulse</span>
          <span className="hidden sm:block text-xs text-gray-400 font-medium">Ontario LTB Wait Times</span>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/update" className="text-sm text-gray-500 hover:text-gray-800 transition-colors hidden sm:block">
            Update my timeline
          </Link>
          <Link href="/submit"
            className="text-sm font-semibold bg-brand text-white px-4 py-2 rounded-lg hover:bg-brand-dark transition-colors">
            Submit your timeline
          </Link>
        </div>
      </div>
    </nav>
  )
}

function SuccessBanner() {
  return (
    <div className="bg-green-50 border-b border-green-200 px-5 py-3 text-center text-sm text-green-800">
      ✓ Your timeline was submitted — thank you for helping the community!
    </div>
  )
}

function StatsBar({ stats }: { stats: Stats }) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-6">
      {/* Total count — most prominent */}
      <div className="md:col-span-1 bg-brand rounded-xl px-5 py-4 text-center">
        <div className="text-3xl font-bold text-white">{stats.total.toLocaleString()}</div>
        <div className="text-xs font-medium text-blue-100 mt-0.5">Timelines submitted</div>
      </div>
      <div className="bg-white rounded-xl border border-gray-200 px-5 py-4 text-center">
        <div className="text-2xl font-bold text-brand">{stats.medianAll != null ? `${stats.medianAll}` : '—'}</div>
        <div className="text-xs font-medium text-gray-500 mt-0.5">Median days (all)</div>
        <div className="text-xs text-gray-400">resolved + scheduled</div>
      </div>
      <div className="bg-white rounded-xl border border-gray-200 px-5 py-4 text-center">
        <div className="text-2xl font-bold text-brand">{stats.medianLandlord != null ? `${stats.medianLandlord}` : '—'}</div>
        <div className="text-xs font-medium text-gray-500 mt-0.5">Median days — landlord</div>
        <div className="text-xs text-gray-400">L-type applications</div>
      </div>
      <div className="bg-white rounded-xl border border-gray-200 px-5 py-4 text-center">
        <div className="text-2xl font-bold text-brand">{stats.medianTenant != null ? `${stats.medianTenant}` : '—'}</div>
        <div className="text-xs font-medium text-gray-500 mt-0.5">Median days — tenant</div>
        <div className="text-xs text-gray-400">T-type applications</div>
      </div>
    </div>
  )
}

function FilterBar({ role, appType, region }: { role: string; appType: string; region: string }) {
  return (
    <form method="get" className="flex flex-wrap gap-2 items-end">
      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-gray-500">Role</label>
        <select name="role" defaultValue={role} className="input text-sm py-1.5 pr-8 min-w-[130px]">
          <option value="">All roles</option>
          <option value="landlord">Landlord</option>
          <option value="tenant">Tenant</option>
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-gray-500">Application type</label>
        <select name="type" defaultValue={appType} className="input text-sm py-1.5 pr-8 min-w-[220px]">
          <option value="">All types</option>
          <optgroup label="Landlord">
            {ALL_APP_TYPES.filter(t => t.code.startsWith('L')).map(t => (
              <option key={t.code} value={t.code}>{t.label}</option>
            ))}
          </optgroup>
          <optgroup label="Tenant">
            {ALL_APP_TYPES.filter(t => t.code.startsWith('T')).map(t => (
              <option key={t.code} value={t.code}>{t.label}</option>
            ))}
          </optgroup>
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label className="text-xs font-medium text-gray-500">Region</label>
        <select name="region" defaultValue={region} className="input text-sm py-1.5 pr-8 min-w-[180px]">
          <option value="">All regions</option>
          {REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
        </select>
      </div>
      <button type="submit"
        className="text-sm font-medium bg-brand text-white px-4 py-[7px] rounded-lg hover:bg-brand-dark transition-colors">
        Filter
      </button>
      {(role || appType || region) && (
        <a href="/" className="text-sm text-gray-400 hover:text-gray-600 py-[7px]">Clear</a>
      )}
    </form>
  )
}

function SubmissionsTable({
  submissions,
  matchedFileNumbers,
}: {
  submissions: LtbSubmission[]
  matchedFileNumbers: Set<string>
}) {
  if (!submissions.length) {
    return (
      <div className="text-center py-16 bg-white rounded-xl border border-gray-200 text-gray-400">
        <p className="text-lg font-medium mb-2">No submissions yet</p>
        <p className="text-sm">
          Be the first —{' '}
          <Link href="/submit" className="text-brand hover:underline">submit your timeline</Link>
        </p>
      </div>
    )
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-200 text-xs text-gray-500 font-semibold uppercase tracking-wide">
            <th className="px-4 py-3 text-left">Role</th>
            <th className="px-4 py-3 text-left">Type</th>
            <th className="px-4 py-3 text-left">Region</th>
            <th className="px-4 py-3 text-left">Filed</th>
            <th className="px-4 py-3 text-left">Status</th>
            <th className="px-4 py-3 text-left">Wait</th>
            <th className="px-4 py-3 text-left">Format</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100 bg-white">
          {submissions.map(s => {
            const days      = waitDays(s)
            const matched   = s.ltb_file_number ? matchedFileNumbers.has(s.ltb_file_number) : false
            const waitCls   = waitColor(days, s.status)
            return (
              <tr key={s.id} className="hover:bg-gray-50 transition-colors">
                <td className="px-4 py-3">
                  <div className="flex flex-col gap-1">
                    <span className={`badge ${s.role === 'landlord' ? 'bg-blue-50 text-blue-700' : 'bg-purple-50 text-purple-700'}`}>
                      {s.role === 'landlord' ? 'Landlord' : 'Tenant'}
                    </span>
                    {matched && (
                      <span className="badge bg-amber-50 text-amber-700 text-[10px]">🔗 Both parties</span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 font-medium text-gray-800">{s.application_type}</td>
                <td className="px-4 py-3 text-gray-600">{s.region}</td>
                <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{fmtDate(s.filed_date)}</td>
                <td className="px-4 py-3">
                  {s.status === 'resolved'  && <span className="badge bg-green-50 text-green-700">Resolved</span>}
                  {s.status === 'scheduled' && <span className="badge bg-yellow-50 text-yellow-700">Scheduled</span>}
                  {s.status === 'waiting'   && <span className="badge bg-gray-100 text-gray-600">Waiting</span>}
                </td>
                <td className="px-4 py-3">
                  <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${waitCls}`}>
                    {days} days{s.status === 'waiting' ? ' *' : ''}
                  </span>
                </td>
                <td className="px-4 py-3 text-gray-500 capitalize">{s.hearing_format ?? '—'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
      <div className="px-4 py-2 bg-gray-50 border-t border-gray-200 text-xs text-gray-400">
        * Still accumulating — no hearing date yet. Showing up to 100 most recent.
        🔗 Both parties reported = landlord &amp; tenant both submitted the same LTB file number.
      </div>
    </div>
  )
}

function HowItWorks() {
  return (
    <section className="py-16 px-5 bg-brand-light">
      <div className="max-w-4xl mx-auto">
        <h2 className="text-2xl font-bold text-gray-900 mb-2 text-center">How it works</h2>
        <p className="text-gray-500 text-center mb-10 text-sm">Three steps, two minutes.</p>
        <div className="grid md:grid-cols-3 gap-6">
          {[
            { n: '1', title: 'Submit your timeline', body: 'Fill out a short anonymous form. Tell us your application type, when you filed, and your current status.' },
            { n: '2', title: 'Get your update code', body: 'You\'ll receive a unique code like LTB-R4KTX2. Save it — use it anytime to update your status when things change.' },
            { n: '3', title: 'Everyone benefits', body: 'Your data helps others understand real wait times. The more people submit, the clearer the picture gets.' },
          ].map(s => (
            <div key={s.n} className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="w-8 h-8 rounded-full bg-brand text-white text-sm font-bold flex items-center justify-center mb-4">{s.n}</div>
              <h3 className="font-semibold text-gray-900 mb-2">{s.title}</h3>
              <p className="text-sm text-gray-500 leading-relaxed">{s.body}</p>
            </div>
          ))}
        </div>
        <div className="mt-8 text-center">
          <Link href="/submit"
            className="inline-block bg-brand text-white font-semibold px-8 py-3 rounded-xl hover:bg-brand-dark transition-colors">
            Submit your timeline
          </Link>
        </div>
      </div>
    </section>
  )
}

function Footer() {
  return (
    <footer className="bg-gray-900 text-gray-500 py-10 px-5 text-sm">
      <div className="max-w-6xl mx-auto flex flex-col md:flex-row justify-between gap-4">
        <div>
          <p className="text-white font-semibold mb-1">LTB Pulse</p>
          <p className="text-xs max-w-sm leading-relaxed">
            A community project tracking Ontario LTB hearing wait times.
            Not affiliated with Tribunals Ontario or the Government of Ontario.
            Data is user-submitted and not independently verified.
          </p>
        </div>
        <div className="text-xs space-y-2">
          <p><Link href="/update" className="hover:text-gray-300 transition-colors">Update my timeline →</Link></p>
          <p><a href="https://tribunalsontario.ca/ltb/" target="_blank" rel="noopener noreferrer" className="hover:text-gray-300 transition-colors">Official LTB website →</a></p>
          <p><a href="https://tribunalsontario.ca/en/about/open-data/" target="_blank" rel="noopener noreferrer" className="hover:text-gray-300 transition-colors">Tribunals Ontario open data →</a></p>
        </div>
      </div>
    </footer>
  )
}

// ── Page ──────────────────────────────────────────────────────────────────────

export default async function HomePage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>
}) {
  const role      = typeof searchParams.role   === 'string' ? searchParams.role   : ''
  const appType   = typeof searchParams.type   === 'string' ? searchParams.type   : ''
  const region    = typeof searchParams.region === 'string' ? searchParams.region : ''
  const submitted = searchParams.submitted === '1'

  const [stats, submissions] = await Promise.all([
    getStats(),
    getSubmissions(role || undefined, appType || undefined, region || undefined),
  ])

  // Compute cross-referenced file numbers (same number, both landlord + tenant submitted)
  const fileNumberMap = new Map<string, { landlord: boolean; tenant: boolean }>()
  for (const s of submissions) {
    if (s.ltb_file_number) {
      const entry = fileNumberMap.get(s.ltb_file_number) ?? { landlord: false, tenant: false }
      if (s.role === 'landlord') entry.landlord = true
      else entry.tenant = true
      fileNumberMap.set(s.ltb_file_number, entry)
    }
  }
  const matchedFileNumbers = new Set(
    [...fileNumberMap.entries()].filter(([, v]) => v.landlord && v.tenant).map(([k]) => k)
  )

  return (
    <div className="min-h-screen bg-gray-50">
      <Nav />
      {submitted && <div className="pt-14"><SuccessBanner /></div>}

      <main className={submitted ? '' : 'pt-14'}>
        <section className="bg-white border-b border-gray-200 px-5 py-10">
          <div className="max-w-6xl mx-auto">
            <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-3">
              Ontario LTB Hearing Wait Times
            </h1>
            <p className="text-gray-500 max-w-2xl">
              Real timelines crowdsourced by landlords and tenants across Ontario.
              The official data is months out of date — this isn&apos;t.
            </p>
            <StatsBar stats={stats} />
          </div>
        </section>

        <section className="px-5 py-8">
          <div className="max-w-6xl mx-auto space-y-4">
            <FilterBar role={role} appType={appType} region={region} />
            <SubmissionsTable submissions={submissions} matchedFileNumbers={matchedFileNumbers} />
          </div>
        </section>

        <HowItWorks />
      </main>

      <Footer />
    </div>
  )
}
