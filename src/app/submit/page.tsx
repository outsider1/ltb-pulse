'use client'

import { useState } from 'react'
import Link from 'next/link'
import { LANDLORD_APP_TYPES, TENANT_APP_TYPES, REGIONS } from '@/lib/ltb-types'

type Role   = 'landlord' | 'tenant' | ''
type Status = 'waiting' | 'scheduled' | 'resolved' | ''

interface FormState {
  role:             Role
  application_type: string
  region:           string
  filed_date:       string
  status:           Status
  hearing_date:     string
  hearing_format:   string
  outcome:          string
  ltb_file_number:  string
  email:            string
}

const EMPTY: FormState = {
  role: '', application_type: '', region: '', filed_date: '',
  status: '', hearing_date: '', hearing_format: '', outcome: '',
  ltb_file_number: '', email: '',
}

function FieldLabel({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2 mb-3">
      <span className="w-6 h-6 rounded-full bg-brand text-white text-xs font-bold flex items-center justify-center shrink-0">
        {n}
      </span>
      <span className="text-sm font-semibold text-gray-800">{children}</span>
    </div>
  )
}

function RadioGroup({ options, value, onChange }: {
  options: { value: string; label: string }[]
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)}
          className={`px-4 py-2 rounded-lg border text-sm font-medium transition-colors ${
            value === o.value
              ? 'bg-brand text-white border-brand'
              : 'bg-white text-gray-700 border-gray-200 hover:border-brand hover:text-brand'
          }`}>
          {o.label}
        </button>
      ))}
    </div>
  )
}

export default function SubmitPage() {
  const [form, setForm]         = useState<FormState>(EMPTY)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError]       = useState('')
  const [updateCode, setUpdateCode] = useState('')

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => {
      const next = { ...f, [key]: value }
      if (key === 'role') next.application_type = ''
      if (key === 'status' && value === 'waiting') {
        next.hearing_date = ''; next.hearing_format = ''; next.outcome = ''
      }
      return next
    })
  }

  const appTypes  = form.role === 'landlord' ? LANDLORD_APP_TYPES : form.role === 'tenant' ? TENANT_APP_TYPES : []
  const needsHearing = form.status === 'scheduled' || form.status === 'resolved'
  const today     = new Date().toISOString().split('T')[0]

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!form.role || !form.application_type || !form.region || !form.filed_date || !form.status) {
      setError('Please complete all required fields.'); return
    }
    if (needsHearing && !form.hearing_date) {
      setError('Please enter the hearing date.'); return
    }
    setSubmitting(true)
    try {
      const body: Record<string, string> = {
        role: form.role, application_type: form.application_type,
        region: form.region, filed_date: form.filed_date, status: form.status,
      }
      if (form.hearing_date)   body.hearing_date   = form.hearing_date
      if (form.hearing_format) body.hearing_format = form.hearing_format
      if (form.outcome)        body.outcome        = form.outcome
      if (form.ltb_file_number.trim()) body.ltb_file_number = form.ltb_file_number.trim()
      if (form.email.trim())   body.email          = form.email.trim()

      const res = await fetch('/api/submissions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? `Error ${res.status}`)
      setUpdateCode(data.update_code)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  // ── Success ────────────────────────────────────────────────────────────────
  if (updateCode) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <nav className="bg-white border-b border-gray-200 px-5 h-14 flex items-center">
          <Link href="/" className="text-brand font-bold text-lg tracking-tight">LTB Pulse</Link>
        </nav>
        <div className="flex-1 flex items-center justify-center px-5 py-12">
          <div className="max-w-md w-full">
            <div className="text-center mb-6">
              <div className="w-14 h-14 rounded-full bg-green-100 flex items-center justify-center mx-auto mb-4">
                <svg className="w-7 h-7 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                </svg>
              </div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">Timeline logged!</h1>
              <p className="text-gray-500 text-sm">
                Your anonymous entry has been added to the tracker. Come back anytime to update your status.
              </p>
            </div>

            {/* Update code — prominently displayed */}
            <div className="bg-brand-light border-2 border-brand rounded-xl p-6 text-center mb-6">
              <p className="text-sm font-semibold text-brand mb-2">Your Update Code</p>
              <p className="text-3xl font-bold tracking-widest text-brand font-mono mb-3">{updateCode}</p>
              <p className="text-xs text-brand/70">
                Save this code to update your timeline later — when you get a hearing date or your case resolves.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Link href="/?submitted=1"
                className="flex-1 text-center bg-brand text-white font-semibold px-5 py-3 rounded-xl hover:bg-brand-dark transition-colors">
                See all timelines
              </Link>
              <Link href={`/update?code=${updateCode}`}
                className="flex-1 text-center border border-gray-200 text-gray-700 font-medium px-5 py-3 rounded-xl hover:bg-gray-50 transition-colors">
                Update later →
              </Link>
            </div>
            <button onClick={() => { setForm(EMPTY); setUpdateCode('') }}
              className="w-full mt-3 text-sm text-gray-400 hover:text-gray-600 transition-colors py-2">
              Submit another timeline
            </button>
          </div>
        </div>
      </div>
    )
  }

  // ── Form ───────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200 px-5 h-14 flex items-center justify-between">
        <Link href="/" className="text-brand font-bold text-lg tracking-tight">LTB Pulse</Link>
        <Link href="/" className="text-sm text-gray-500 hover:text-gray-800 transition-colors">← Back</Link>
      </nav>

      <div className="max-w-xl mx-auto px-5 py-12">
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Submit your LTB timeline</h1>
          <p className="text-gray-500 text-sm">Anonymous · takes about 2 minutes · helps everyone waiting.</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">

          {/* 1 — Role */}
          <div className="card">
            <FieldLabel n={1}>Your role</FieldLabel>
            <RadioGroup value={form.role} onChange={v => set('role', v as Role)}
              options={[{ value: 'landlord', label: 'I am a Landlord' }, { value: 'tenant', label: 'I am a Tenant' }]} />
          </div>

          {/* 2 — App type */}
          {form.role && (
            <div className="card">
              <FieldLabel n={2}>Application type</FieldLabel>
              <select value={form.application_type} onChange={e => set('application_type', e.target.value)} className="input" required>
                <option value="">Select application type…</option>
                {appTypes.map(t => <option key={t.code} value={t.code}>{t.label}</option>)}
              </select>
            </div>
          )}

          {/* 3 — Region */}
          {form.application_type && (
            <div className="card">
              <FieldLabel n={3}>Region</FieldLabel>
              <select value={form.region} onChange={e => set('region', e.target.value)} className="input" required>
                <option value="">Select your region…</option>
                {REGIONS.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
          )}

          {/* 4 — Filed date */}
          {form.region && (
            <div className="card">
              <FieldLabel n={4}>When did you file?</FieldLabel>
              <input type="date" value={form.filed_date} max={today}
                onChange={e => set('filed_date', e.target.value)} className="input" required />
              <p className="text-xs text-gray-400 mt-2">The date you submitted your application to the LTB.</p>
            </div>
          )}

          {/* 5 — Status */}
          {form.filed_date && (
            <div className="card">
              <FieldLabel n={5}>Current status</FieldLabel>
              <RadioGroup value={form.status} onChange={v => set('status', v as Status)}
                options={[
                  { value: 'waiting',   label: 'Still waiting for a hearing date' },
                  { value: 'scheduled', label: 'Hearing scheduled' },
                  { value: 'resolved',  label: 'Hearing completed / Resolved' },
                ]} />
            </div>
          )}

          {/* 6 — Hearing date */}
          {needsHearing && (
            <div className="card">
              <FieldLabel n={6}>Hearing date</FieldLabel>
              <input type="date" value={form.hearing_date} min={form.filed_date}
                onChange={e => set('hearing_date', e.target.value)} className="input" required />
            </div>
          )}

          {/* 7 — Hearing format */}
          {needsHearing && form.hearing_date && (
            <div className="card">
              <FieldLabel n={7}>Hearing format</FieldLabel>
              <RadioGroup value={form.hearing_format} onChange={v => set('hearing_format', v)}
                options={[
                  { value: 'video', label: 'Video' },
                  { value: 'phone', label: 'Phone' },
                  { value: 'in-person', label: 'In-person' },
                ]} />
            </div>
          )}

          {/* 8 — Outcome (resolved only) */}
          {form.status === 'resolved' && form.hearing_date && (
            <div className="card">
              <FieldLabel n={8}>Outcome <span className="text-gray-400 font-normal">(optional)</span></FieldLabel>
              <RadioGroup value={form.outcome} onChange={v => set('outcome', v)}
                options={[
                  { value: 'in-favor', label: 'In my favour' },
                  { value: 'against',  label: 'Against me' },
                  { value: 'settled',  label: 'Settled' },
                ]} />
            </div>
          )}

          {/* 9 — LTB File Number (optional) */}
          {form.status && (
            <div className="card">
              <FieldLabel n={9}>LTB File Number <span className="text-gray-400 font-normal">(optional)</span></FieldLabel>
              <input type="text" value={form.ltb_file_number} placeholder="e.g. TST-12345-24"
                onChange={e => set('ltb_file_number', e.target.value)} className="input" maxLength={30} />
              <p className="text-xs text-gray-400 mt-2">
                Found on your application documents. Adding this lets us match your entry with
                the other party if they also submit — we&apos;ll show a &ldquo;🔗 Both parties reported&rdquo; badge.
              </p>
            </div>
          )}

          {/* 10 — Email (optional) */}
          {form.status && (
            <div className="card">
              <FieldLabel n={10}>Email <span className="text-gray-400 font-normal">(optional)</span></FieldLabel>
              <input type="email" value={form.email} placeholder="you@example.com"
                onChange={e => set('email', e.target.value)} className="input" />
              <p className="text-xs text-gray-400 mt-2">
                Never shown publicly. We&apos;ll use this to send you a magic update link when it&apos;s
                time to update your timeline.
              </p>
            </div>
          )}

          {error && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3">{error}</p>
          )}

          {form.status && (
            <button type="submit" disabled={submitting}
              className="w-full bg-brand text-white font-semibold py-3 rounded-xl hover:bg-brand-dark transition-colors disabled:opacity-60 disabled:cursor-not-allowed">
              {submitting ? 'Submitting…' : 'Submit timeline →'}
            </button>
          )}
        </form>

        <p className="text-xs text-gray-400 text-center mt-6">
          Anonymous submissions only. Not affiliated with Tribunals Ontario.
        </p>
      </div>
    </div>
  )
}
