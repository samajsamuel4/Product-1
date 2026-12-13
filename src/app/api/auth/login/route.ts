import { NextResponse } from 'next/server'
import { z } from 'zod'
import { sql } from '@/lib/db'
import { createSession, verifyPassword } from '@/lib/auth'
import { rateLimitRequest } from '@/lib/rate-limit'

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(200),
})

export async function POST(req: Request) {
  if (await rateLimitRequest('auth-login', req, { windowMs: 60_000, max: 10 })) {
    return NextResponse.json({ ok: false, error: 'rate_limited' }, { status: 429 })
  }
  try {
    const body = schema.parse(await req.json())
    const email = body.email.trim().toLowerCase()
    const rows = await sql<{ id: string; password_hash: string; email_verified: boolean }>(
      `select id, password_hash, coalesce(email_verified, false) as email_verified
       from users where email = $1`,
      [email],
    )
    const user = rows[0]
    if (!user || !(await verifyPassword(body.password, user.password_hash))) {
      return NextResponse.json({ ok: false, error: 'invalid_credentials' }, { status: 401 })
    }
    if (!user.email_verified) {
      return NextResponse.json({ ok: false, error: 'email_unverified' }, { status: 403 })
    }
    await createSession(user.id)
    return NextResponse.json({ ok: true })
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ ok: false, error: 'invalid' }, { status: 400 })
    }
    return NextResponse.json({ ok: false, error: 'server' }, { status: 500 })
  }
}
