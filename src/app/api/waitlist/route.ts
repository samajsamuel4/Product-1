import { NextResponse } from 'next/server'
import { z } from 'zod'
import { sql } from '@/lib/db'
import { rateLimitRequest } from '@/lib/rate-limit'

const schema = z.object({
  email: z.string().email().max(200),
  lang: z.enum(['sk', 'en']).optional(),
})

export async function POST(req: Request) {
  if (await rateLimitRequest('waitlist', req, { windowMs: 60_000, max: 5 })) {
    return NextResponse.json({ ok: false, error: 'rate_limited' }, { status: 429 })
  }
  try {
    const body = schema.parse(await req.json())
    const email = body.email.trim().toLowerCase()
    const lang = body.lang === 'en' ? 'en' : 'sk'
    const existing = await sql(`select id from waitlist where email = $1`, [email])
    if (existing[0]) {
      return NextResponse.json({ ok: true, duplicate: true })
    }
    await sql(`insert into waitlist (email, lang) values ($1, $2)`, [email, lang])
    return NextResponse.json({ ok: true, duplicate: false })
  } catch {
    return NextResponse.json({ ok: false, error: 'invalid_email' }, { status: 400 })
  }
}

export async function GET() {
  return NextResponse.json({ ok: false, error: 'method_not_allowed' }, { status: 405 })
}
