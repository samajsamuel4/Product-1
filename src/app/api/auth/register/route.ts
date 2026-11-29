import { createHash, randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { sql, newId } from '@/lib/db'
import { sendEmail } from '@/lib/email'
import { rateLimitRequest } from '@/lib/rate-limit'
import { canMockEmail, getAppOrigin, isHostedProduction } from '@/lib/app-url'

const schema = z.object({
  email: z.string().email().max(200),
  name: z.string().max(120).optional(),
  company_name: z.string().max(200).optional(),
})

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export async function POST(req: Request) {
  if (rateLimitRequest('auth-register', req, { windowMs: 60_000, max: 5 })) {
    return NextResponse.json({ ok: false, error: 'rate_limited' }, { status: 429 })
  }
  try {
    const hasResend = Boolean(process.env.RESEND_API_KEY?.trim())
    if (isHostedProduction() && !hasResend) {
      return NextResponse.json(
        { ok: false, error: 'email_unavailable', message: 'Registration requires e-mail delivery' },
        { status: 503 },
      )
    }

    const origin = getAppOrigin()
    if (!origin) {
      return NextResponse.json(
        { ok: false, error: 'app_url_unset', message: 'APP_URL must be configured' },
        { status: 503 },
      )
    }

    const body = schema.parse(await req.json())
    const email = body.email.trim().toLowerCase()

    // Already-verified accounts cannot be taken over.
    const existing = await sql<{ id: string; email_verified: boolean }>(
      `select id, coalesce(email_verified, false) as email_verified from users where email = $1`,
      [email],
    )
    if (existing[0]?.email_verified) {
      return NextResponse.json({ ok: false, error: 'email_taken' }, { status: 409 })
    }
    // Drop any leftover unverified user row (legacy) — password must not stick around.
    if (existing[0] && !existing[0].email_verified) {
      await sql(`delete from sessions where user_id = $1`, [existing[0].id])
      await sql(`delete from users where id = $1`, [existing[0].id])
    }

    const id = newId()
    const verifyToken = randomBytes(32).toString('hex')
    const expires = new Date(Date.now() + 60 * 60 * 1000) // 1 hour

    // Upsert pending signup (no password stored — set only after e-mail proof).
    await sql(`delete from pending_signups where email = $1`, [email])
    await sql(
      `insert into pending_signups (id, email, name, company_name, token_hash, expires_at)
       values ($1, $2, $3, $4, $5, $6)`,
      [
        id,
        email,
        body.name?.trim() || '',
        body.company_name?.trim() || '',
        hashToken(verifyToken),
        expires.toISOString(),
      ],
    )

    // Link goes to set-password — never auto-activates an attacker-chosen password.
    const verifyUrl = `${origin}/set-password?token=${verifyToken}`
    const mailed = await sendEmail({
      to: email,
      subject: 'Overte e-mail / Verify your email — Invoice Copilot',
      html: `<p>Potvrďte e-mail a nastavte heslo:</p><p><a href="${verifyUrl}">${verifyUrl}</a></p>`,
      text: `Verify your email and set a password: ${verifyUrl}`,
    })

    if (!mailed.ok) {
      await sql(`delete from pending_signups where id = $1`, [id])
      return NextResponse.json({ ok: false, error: 'email_send_failed' }, { status: 502 })
    }

    const payload: Record<string, unknown> = {
      ok: true,
      needs_verification: true,
      email_mocked: mailed.mocked,
    }
    if (mailed.mocked && canMockEmail()) {
      payload.verify_path = `/set-password?token=${verifyToken}`
    }
    return NextResponse.json(payload)
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ ok: false, error: 'invalid' }, { status: 400 })
    }
    return NextResponse.json({ ok: false, error: 'server' }, { status: 500 })
  }
}
