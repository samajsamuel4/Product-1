import { NextResponse } from 'next/server'
import { z } from 'zod'
import { sql } from '@/lib/db'

const schema = z.object({
  email: z.string().email().max(200),
  lang: z.enum(['sk', 'en']).optional(),
})

const buckets = new Map<string, number[]>()
const WINDOW_MS = 60_000
const MAX = 5

function rateLimited(ip: string): boolean {
  const now = Date.now()
  const recent = (buckets.get(ip) || []).filter((t) => now - t < WINDOW_MS)
  if (recent.length >= MAX) {
    buckets.set(ip, recent)
    return true
  }
  recent.push(now)
  buckets.set(ip, recent)
  return false
}

function clientIp(req: Request): string {
  // Prefer platform IP; do not trust first XFF hop alone for rate limits.
  const real = req.headers.get('x-real-ip')
  if (real) return real.trim()
  return req.headers.get('cf-connecting-ip')?.trim() || 'unknown'
}

export async function POST(req: Request) {
  const ip = clientIp(req)
  if (rateLimited(ip)) {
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
