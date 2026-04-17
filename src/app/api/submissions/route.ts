import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { z } from 'zod'
import { rateLimit } from '@/lib/rate-limit'
import { generateUpdateCode } from '@/lib/ltb-types'
import { sendUpdateCodeEmail } from '@/lib/email'

function getAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) throw new Error('Supabase is not configured.')
  return createClient(url, key)
}

function getAnonClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  if (!url || !key) throw new Error('Supabase is not configured.')
  return createClient(url, key)
}

const SubmissionSchema = z.object({
  role:             z.enum(['landlord', 'tenant']),
  application_type: z.enum(['L1','L2','L3','L9','L10','T1','T2','T3','T5','T6','T8']),
  region:           z.enum([
    'Toronto','Hamilton','Mississauga / Brampton','Ottawa','London',
    'Thunder Bay','Windsor','Kingston','Sudbury','Barrie','Other',
  ]),
  filed_date:       z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Invalid date (YYYY-MM-DD)'),
  status:           z.enum(['waiting', 'scheduled', 'resolved']),
  hearing_date:     z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().nullable(),
  hearing_format:   z.enum(['video', 'phone', 'in-person']).optional().nullable(),
  outcome:          z.enum(['in-favor', 'against', 'settled']).optional().nullable(),
  email:            z.string().email().optional().nullable(),
  ltb_file_number:  z.string().max(30).optional().nullable(),
}).refine((d) => {
  if ((d.status === 'scheduled' || d.status === 'resolved') && !d.hearing_date) return false
  if (d.hearing_date && d.hearing_date < d.filed_date) return false
  if (d.filed_date > new Date().toISOString().split('T')[0]) return false
  return true
}, { message: 'Invalid date combination.' })

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = req.nextUrl
    const role    = searchParams.get('role')   ?? undefined
    const appType = searchParams.get('type')   ?? undefined
    const region  = searchParams.get('region') ?? undefined

    const sb = getAnonClient()
    let q = sb
      .from('ltb_submissions')
      .select('id,role,application_type,region,filed_date,status,hearing_date,hearing_format,outcome,update_code,ltb_file_number,created_at')
      .order('created_at', { ascending: false })
      .limit(100)
    if (role)    q = q.eq('role', role)
    if (appType) q = q.eq('application_type', appType)
    if (region)  q = q.eq('region', region)

    const { data, error } = await q
    if (error) throw error
    return NextResponse.json({ submissions: data })
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Error' }, { status: 500 })
  }
}

export async function POST(req: NextRequest) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
  if (!rateLimit(`ltb-submit:${ip}`, 3, 3_600_000)) {
    return NextResponse.json(
      { error: 'Too many submissions. Please wait before submitting again.' },
      { status: 429 },
    )
  }

  let body: unknown
  try { body = await req.json() }
  catch { return NextResponse.json({ error: 'Invalid JSON.' }, { status: 400 }) }

  const parsed = SubmissionSchema.safeParse(body)
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors.map(e => e.message).join('; ') },
      { status: 422 },
    )
  }

  let update_code = ''
  const sb = getAdminClient()
  for (let i = 0; i < 5; i++) {
    const candidate = generateUpdateCode()
    const { data } = await sb
      .from('ltb_submissions')
      .select('id')
      .eq('update_code', candidate)
      .maybeSingle()
    if (!data) { update_code = candidate; break }
  }
  if (!update_code) {
    return NextResponse.json({ error: 'Could not generate unique code. Please try again.' }, { status: 500 })
  }

  try {
    const { error } = await sb.from('ltb_submissions').insert({
      role:             parsed.data.role,
      application_type: parsed.data.application_type,
      region:           parsed.data.region,
      filed_date:       parsed.data.filed_date,
      status:           parsed.data.status,
      hearing_date:     parsed.data.hearing_date   ?? null,
      hearing_format:   parsed.data.hearing_format ?? null,
      outcome:          parsed.data.outcome        ?? null,
      email:            parsed.data.email          ?? null,
      ltb_file_number:  parsed.data.ltb_file_number?.trim().toUpperCase() ?? null,
      update_code,
    })
    if (error) throw error

    if (parsed.data.email) {
      sendUpdateCodeEmail({
        to:              parsed.data.email,
        updateCode:      update_code,
        role:            parsed.data.role,
        applicationCode: parsed.data.application_type,
        region:          parsed.data.region,
        filedDate:       parsed.data.filed_date,
      }).catch(err => console.error('Email send failed:', err))
    }

    return NextResponse.json({ ok: true, update_code }, { status: 201 })
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : 'Database error' }, { status: 500 })
  }
}
