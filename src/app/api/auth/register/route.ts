import { createHash, randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { sql, newId } from '@/lib/db'
import { createSession, hashPassword } from '@/lib/auth'
import { FREE_BETA } from '@/lib/flags'
import { sendEmail } from '@/lib/email'
import { rateLimitRequest } from '@/lib/rate-limit'
import { canMockEmail, getAppOrigin } from '@/lib/app-url'

const schema = z.object({
  email: z.string().email().max(200),
  password: z.string().min(8).max(200).optional(),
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
    const body = schema.parse(await req.json())
    const email = body.email.trim().toLowerCase()

    const existing = await sql<{ id: string; email_verified: boolean }>(
      `select id, coalesce(email_verified, false) as email_verified from users where email = $1`,
      [email],
    )
    if (existing[0]?.email_verified) {
      return NextResponse.json({ ok: false, error: 'email_taken' }, { status: 409 })
    }
    if (existing[0] && !existing[0].email_verified) {
      await sql(`delete from sessions where user_id = $1`, [existing[0].id])
      await sql(`delete from users where id = $1`, [existing[0].id])
    }

    // Free beta without Resend: instant signup (password required), no e-mail gate.
    if (FREE_BETA && !hasResend) {
      const password = body.password?.trim() || ''
      if (password.length < 8) {
        return NextResponse.json({ ok: false, error: 'password_required' }, { status: 400 })
      }
      const userId = newId()
      const password_hash = await hashPassword(password)
      await sql(
        `insert into users (
           id, email, password_hash, name, company_name, email_verified,
           verify_token_hash, verify_token_expires_at
         ) values ($1, $2, $3, $4, $5, true, null, null)`,
        [
          userId,
          email,
          password_hash,
          body.name?.trim() || '',
          body.company_name?.trim() || '',
        ],
      )
      await sql(`delete from pending_signups where email = $1`, [email])
      await createSession(userId)
      return NextResponse.json({ ok: true, instant: true, free_beta: true })
    }

    const origin = getAppOrigin()
    if (!origin) {
      return NextResponse.json(
        { ok: false, error: 'app_url_unset', message: 'APP_URL must be configured' },
        { status: 503 },
      )
    }

    const id = newId()
    const verifyToken = randomBytes(32).toString('hex')
    const expires = new Date(Date.now() + 60 * 60 * 1000)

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
