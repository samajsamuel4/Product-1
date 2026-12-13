import { createHash } from 'node:crypto'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { sql, newId } from '@/lib/db'
import { createSession, hashPassword } from '@/lib/auth'
import { rateLimitRequest } from '@/lib/rate-limit'

const schema = z.object({
  token: z.string().min(20).max(200),
  password: z.string().min(8).max(200),
})

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export async function POST(req: Request) {
  if (await rateLimitRequest('auth-complete', req, { windowMs: 60_000, max: 10 })) {
    return NextResponse.json({ ok: false, error: 'rate_limited' }, { status: 429 })
  }
  try {
    const body = schema.parse(await req.json())
    const tokenHash = hashToken(body.token.trim())

    const pending = await sql<{
      id: string
      email: string
      name: string
      company_name: string
    }>(
      `select id, email, name, company_name from pending_signups
       where token_hash = $1 and expires_at > now()
       limit 1`,
      [tokenHash],
    )
    const row = pending[0]
    if (!row) {
      return NextResponse.json({ ok: false, error: 'invalid_token' }, { status: 400 })
    }

    // Never overwrite an already-verified account (anti-takeover).
    const existing = await sql<{ id: string; email_verified: boolean }>(
      `select id, coalesce(email_verified, false) as email_verified from users where email = $1`,
      [row.email],
    )
    if (existing[0]?.email_verified) {
      await sql(`delete from pending_signups where id = $1`, [row.id])
      return NextResponse.json({ ok: false, error: 'email_taken' }, { status: 409 })
    }
    if (existing[0]) {
      await sql(`delete from sessions where user_id = $1`, [existing[0].id])
      await sql(`delete from users where id = $1`, [existing[0].id])
    }

    const userId = newId()
    const password_hash = await hashPassword(body.password)
    await sql(
      `insert into users (
         id, email, password_hash, name, company_name, email_verified,
         verify_token_hash, verify_token_expires_at
       ) values ($1, $2, $3, $4, $5, true, null, null)`,
      [userId, row.email, password_hash, row.name, row.company_name],
    )
    // One-time token: consume pending row.
    await sql(`delete from pending_signups where id = $1`, [row.id])
    await createSession(userId)
    return NextResponse.json({ ok: true })
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ ok: false, error: 'invalid' }, { status: 400 })
    }
    return NextResponse.json({ ok: false, error: 'server' }, { status: 500 })
  }
}
