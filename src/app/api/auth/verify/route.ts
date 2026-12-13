import { NextResponse } from 'next/server'
import { getAppOrigin } from '@/lib/app-url'
import { rateLimitRequest } from '@/lib/rate-limit'

/**
 * Legacy verify links redirect to set-password.
 * Account activation + password happen only via /api/auth/complete.
 */
export async function GET(req: Request) {
  if (await rateLimitRequest('auth-verify', req, { windowMs: 60_000, max: 20 })) {
    return NextResponse.json({ ok: false, error: 'rate_limited' }, { status: 429 })
  }
  const origin = getAppOrigin() || 'http://127.0.0.1:3000'
  const token = new URL(req.url).searchParams.get('token')?.trim() || ''
  if (!token || token.length < 20) {
    return NextResponse.redirect(new URL('/login?error=invalid_token', origin))
  }
  return NextResponse.redirect(new URL(`/set-password?token=${encodeURIComponent(token)}`, origin))
}
