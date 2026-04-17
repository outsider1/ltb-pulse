import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { z } from 'zod'
import { rateLimit } from '@/lib/rate-limit'

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('Supabase is not configured.')
  return createClient(url, key)
}

// ── GET /api/submissions/[code] ───────────────────────────────────────────────

export async function GET(
  _req: NextRequest,
  { params }: { params: { code: string } },
) {
  const code = params.code?.toUpperCase()
  if (!code) return NextResponse.json({ error: 'No code provided.' }, { status: 400 })

  try {
    const sb = getAdminClient()
    const { data, error } = await sb
      .from('ltb_submissions')
      .select('id,role,application_type,region,filed_date,status,hearing_date,hearing_format,outcome,update_code,ltb_file_number,created_at')
      .eq('update_code', code)
      .maybeSingle()

    if (error) throw error
    if (!data)  return NextResponse.json({ error: 'Code not found.' }, { status: 404 })
    return NextResponse.json({ submission: data })
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Error' }, { status: 500 })
  }
}

// ── PATCH /api/submissions/[code] ─────────────────────────────────────────────

const UpdateSchema = z.object({
  status:        z.enum(['waiting', 'scheduled', 'resolved']),
  hearing_date:  z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  hearing_format: z.enum(['video', 'phone', 'in-person']).optional().nullable(),
  outcome:       z.enum(['in-favor', 'against', 'settled']).optional().nullable(),
})

export async function PATCH(
  req: NextRequest,
  { params }: { params: { code: string } },
) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
  if (!rateLimit(`ltb-update:${ip}`, 10, 3_600_000)) {
    return NextResponse.json({ error: 'Too many requests. Please wait.' }, { status: 429 })
  }

  const code = params.code?.toUpperCase()
  if (!code) return NextResponse.json({ error: 'No code provided.' }, { status: 400 })

  let body: unknown
  try { body = await req.json() }
  catch { return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 }) }

  const parsed = UpdateSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors.map(e => e.message).join('; ') },
      { status: 422 },
    )
  }

  try {
    const sb = getAdminClient()

    // Verify the code exists first
    const { data: existing } = await sb
      .from('ltb_submissions')
      .select('id, filed_date')
      .eq('update_code', code)
      .maybeSingle()

    if (!existing) return NextResponse.json({ error: 'Code not found.' }, { status: 404 })

    // Validate hearing date is after filed date
    if (parsed.data.hearing_date && parsed.data.hearing_date < existing.filed_date) {
      return NextResponse.json({ error: 'Hearing date cannot be before filing date.' }, { status: 422 })
    }

    const { error } = await sb
      .from('ltb_submissions')
      .update({
        status:         parsed.data.status,
        hearing_date:   parsed.data.hearing_date   ?? null,
        hearing_format: parsed.data.hearing_format ?? null,
        outcome:        parsed.data.outcome        ?? null,
      })
      .eq('update_code', code)

    if (error) throw error
    return NextResponse.json({ ok: true })
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Database error' }, { status: 500 })
  }
}
