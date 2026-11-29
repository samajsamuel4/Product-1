import { createHash, randomBytes } from 'node:crypto'
import { NextResponse } from 'next/server'
import { z } from 'zod'
import { sql, newId } from '@/lib/db'
import { hashPassword } from '@/lib/auth'
import { sendEmail } from '@/lib/email'
import { rateLimitRequest } from '@/lib/rate-limit'
import { canMockEmail, getAppOrigin, isHostedProduction } from '@/lib/app-url'

const schema = z.object({
  email: z.string().email().max(200),
  password: z.string().min(8).max(200),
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
    // Production / hosted: require real mail so accounts cannot be squatted unverified.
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
    const existing = await sql(`select id from users where email = $1`, [email])
    if (existing[0]) {
      return NextResponse.json({ ok: false, error: 'email_taken' }, { status: 409 })
    }
    const id = newId()
    const password_hash = await hashPassword(body.password)
    const verifyToken = randomBytes(32).toString('hex')
    const expires = new Date(Date.now() + 24 * 60 * 60 * 1000)

    await sql(
      `insert into users (
         id, email, password_hash, name, company_name,
         email_verified, verify_token_hash, verify_token_expires_at
       ) values ($1, $2, $3, $4, $5, false, $6, $7)`,
      [
        id,
        email,
        password_hash,
        body.name?.trim() || '',
        body.company_name?.trim() || '',
        hashToken(verifyToken),
        expires.toISOString(),
      ],
    )

    const verifyUrl = `${origin}/api/auth/verify?token=${verifyToken}`
    const mailed = await sendEmail({
      to: email,
      subject: 'Overte e-mail / Verify your email — Invoice Copilot',
      html: `<p>Potvrďte registráciu:</p><p><a href="${verifyUrl}">${verifyUrl}</a></p>`,
      text: `Verify your email: ${verifyUrl}`,
    })

    if (!mailed.ok) {
      await sql(`delete from users where id = $1`, [id])
      return NextResponse.json({ ok: false, error: 'email_send_failed' }, { status: 502 })
    }

    // Do not create a session until the e-mail is verified (anti-squatting).
    const payload: Record<string, unknown> = {
      ok: true,
      needs_verification: true,
      email_mocked: mailed.mocked,
    }
    // Local-only helper: expose verify path when mail is mocked.
    if (mailed.mocked && canMockEmail()) {
      payload.verify_path = `/api/auth/verify?token=${verifyToken}`
    }
    return NextResponse.json(payload)
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ ok: false, error: 'invalid' }, { status: 400 })
    }
    return NextResponse.json({ ok: false, error: 'server' }, { status: 500 })
  }
}
