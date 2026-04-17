'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { LtbSubmission, fmtDate, waitDays } from '@/lib/ltb-types'

type Status = 'waiting' | 'scheduled' | 'resolved' | ''

interface UpdateForm {
  status:         Status
  hearing_date:   string
  hearing_format: string
  outcome:        string
}

function RadioGroup({ options, value, onChange }: {
  options: { value: string; label: string }[]
  value: string
  onChange: (v: string) => void
}) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map(o => (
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

function StatusBadge({ status }: { status: string }) {
  if (status === 'resolved')  return <span className="badge bg-green-50 text-green-700">Resolved</span>
  if (status === 'scheduled') return <span className="badge bg-yellow-50 text-yellow-700">Scheduled</span>
  return <span className="badge bg-gray-100 text-gray-600">Waiting</span>
}

export default function UpdatePage() {
  const [codeInput, setCodeInput]   = useState('')
  const [loading, setLoading]       = useState(false)
  const [submission, setSubmission] = useState<LtbSubmission | null>(null)
  const [notFound, setNotFound]     = useState(false)
  const [form, setForm]             = useState<UpdateForm>({ status: '', hearing_date: '', hearing_format: '', outcome: '' })
  const [saving, setSaving]         = useState(false)
  const [saveError, setSaveError]   = useState('')
  const [saved, setSaved]           = useState(false)

  // Auto-load from URL param ?code=LTB-XXXXXX
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const code   = params.get('code')
    if (code) { setCodeInput(code); loadSubmission(code) }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  async function loadSubmission(code: string) {
    setLoading(true); setNotFound(false); setSubmission(null); setSaved(false)
    try {
      const res  = await fetch(`/api/submissions/${code.trim().toUpperCase()}`)
      const data = await res.json()
      if (!res.ok || !data.submission) { setNotFound(true); return }
      setSubmission(data.submission)
      setForm({
        status:         data.submission.status,
        hearing_date:   data.submission.hearing_date  ?? '',
        hearing_format: data.submission.hearing_format ?? '',
        outcome:        data.submission.outcome       ?? '',
      })
    } finally {
      setLoading(false)
    }
  }

  function setField<K extends keyof UpdateForm>(key: K, value: UpdateForm[K]) {
    setForm(f => {
      const next = { ...f, [key]: value }
      if (key === 'status' && value === 'waiting') {
        next.hearing_date = ''; next.hearing_format = ''; next.outcome = ''
      }
      return next
    })
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault()
    if (!submission) return
    setSaveError(''); setSaving(true)
    try {
      const body: Record<string, string | null> = { status: form.status }
      body.hearing_date   = form.hearing_date   || null
      body.hearing_format = form.hearing_format || null
      body.outcome        = form.outcome        || null

      const res  = await fetch(`/api/submissions/${submission.update_code}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? `Error ${res.status}`)
      setSaved(true)
      // Refresh the submission data
      await loadSubmission(submission.update_code)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setSaving(false)
    }
  }

  const needsHearing = form.status === 'scheduled' || form.status === 'resolved'
  const today        = new Date().toISOString().split('T')[0]

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white border-b border-gray-200 px-5 h-14 flex items-center justify-between">
        <Link href="/" className="text-brand font-bold text-lg tracking-tight">LTB Pulse</Link>
        <Link href="/" className="text-sm text-gray-500 hover:text-gray-800 transition-colors">← Back to timelines</Link>
      </nav>

      <div className="max-w-xl mx-auto px-5 py-12">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Update your timeline</h1>
        <p className="text-gray-500 text-sm mb-8">Enter the code you received when you submitted.</p>

        {/* Code lookup */}
        <div className="card mb-6">
          <label className="text-sm font-semibold text-gray-700 block mb-2">Your update code</label>
          <div className="flex gap-2">
            <input type="text" value={codeInput} placeholder="LTB-XXXXXX"
              onChange={e => setCodeInput(e.target.value.toUpperCase())}
              onKeyDown={e => e.key === 'Enter' && loadSubmission(codeInput)}
              className="input font-mono tracking-widest uppercase" maxLength={10} />
            <button onClick={() => loadSubmission(codeInput)} disabled={loading || !codeInput}
              className="bg-brand text-white font-semibold px-5 py-2 rounded-lg hover:bg-brand-dark transition-colors disabled:opacity-50 whitespace-nowrap">
              {loading ? '…' : 'Find'}
            </button>
          </div>
          {notFound && (
            <p className="text-sm text-red-600 mt-2">Code not found. Please check and try again.</p>
          )}
        </div>

        {/* Submission preview */}
        {submission && (
          <>
            <div className="card mb-6 bg-gray-50">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">Your current submission</p>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div><span className="text-gray-400">Role</span><br /><span className="font-medium capitalize">{submission.role}</span></div>
                <div><span className="text-gray-400">Type</span><br /><span className="font-medium">{submission.application_type}</span></div>
                <div><span className="text-gray-400">Region</span><br /><span className="font-medium">{submission.region}</span></div>
                <div><span className="text-gray-400">Filed</span><br /><span className="font-medium">{fmtDate(submission.filed_date)}</span></div>
                <div><span className="text-gray-400">Status</span><br /><StatusBadge status={submission.status} /></div>
                <div><span className="text-gray-400">Wait so far</span><br /><span className="font-medium">{waitDays(submission)} days</span></div>
              </div>
            </div>

            {saved && (
              <div className="bg-green-50 border border-green-200 rounded-xl px-4 py-3 text-sm text-green-800 mb-5">
                ✓ Timeline updated successfully!
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-5">
              <div className="card">
                <p className="text-sm font-semibold text-gray-800 mb-3">Update your status</p>
                <RadioGroup value={form.status} onChange={v => setField('status', v as Status)}
                  options={[
                    { value: 'waiting',   label: 'Still waiting' },
                    { value: 'scheduled', label: 'Hearing scheduled' },
                    { value: 'resolved',  label: 'Resolved' },
                  ]} />
              </div>

              {needsHearing && (
                <div className="card">
                  <p className="text-sm font-semibold text-gray-800 mb-3">Hearing date</p>
                  <input type="date" value={form.hearing_date} min={submission.filed_date} max={today}
                    onChange={e => setField('hearing_date', e.target.value)} className="input" />
                </div>
              )}

              {needsHearing && form.hearing_date && (
                <div className="card">
                  <p className="text-sm font-semibold text-gray-800 mb-3">Hearing format</p>
                  <RadioGroup value={form.hearing_format} onChange={v => setField('hearing_format', v)}
                    options={[
                      { value: 'video', label: 'Video' },
                      { value: 'phone', label: 'Phone' },
                      { value: 'in-person', label: 'In-person' },
                    ]} />
                </div>
              )}

              {form.status === 'resolved' && (
                <div className="card">
                  <p className="text-sm font-semibold text-gray-800 mb-3">Outcome <span className="text-gray-400 font-normal">(optional)</span></p>
                  <RadioGroup value={form.outcome} onChange={v => setField('outcome', v)}
                    options={[
                      { value: 'in-favor', label: 'In my favour' },
                      { value: 'against',  label: 'Against me' },
                      { value: 'settled',  label: 'Settled' },
                    ]} />
                </div>
              )}

              {saveError && (
                <p className="text-sm text-red-600 bg-red-50 border border-red-200 rounded-lg px-4 py-3">{saveError}</p>
              )}

              <button type="submit" disabled={saving || !form.status}
                className="w-full bg-brand text-white font-semibold py-3 rounded-xl hover:bg-brand-dark transition-colors disabled:opacity-60 disabled:cursor-not-allowed">
                {saving ? 'Saving…' : 'Save update →'}
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
