import { createHash } from 'node:crypto'
import { NextResponse } from 'next/server'
import { sql } from '@/lib/db'
import { createSession } from '@/lib/auth'
import { rateLimitRequest } from '@/lib/rate-limit'

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export async function GET(req: Request) {
  if (rateLimitRequest('auth-verify', req, { windowMs: 60_000, max: 20 })) {
    return NextResponse.json({ ok: false, error: 'rate_limited' }, { status: 429 })
  }
  const url = new URL(req.url)
  const token = url.searchParams.get('token')?.trim() || ''
  if (!token || token.length < 20) {
    return NextResponse.redirect(new URL('/login?error=invalid_token', url.origin))
  }

  const rows = await sql<{ id: string }>(
    `select id from users
     where verify_token_hash = $1
       and verify_token_expires_at > now()
       and coalesce(email_verified, false) = false
     limit 1`,
    [hashToken(token)],
  )
  const user = rows[0]
  if (!user) {
    return NextResponse.redirect(new URL('/login?error=invalid_token', url.origin))
  }

  await sql(
    `update users set
       email_verified = true,
       verify_token_hash = null,
       verify_token_expires_at = null
     where id = $1`,
    [user.id],
  )
  await createSession(user.id)
  return NextResponse.redirect(new URL('/app', url.origin))
}
