import { FREE_BETA } from '@/lib/flags'

/** Public production URL — not a secret; used when APP_URL env is unset. */
const PUBLIC_APP_URL = 'https://invoice-copilot.apps.grok.bot'

/**
 * Canonical public origin for links in e-mails.
 * Never derive this from the request Host header (Host-header attacks).
 */
export function getAppOrigin(): string | null {
  const configured = process.env.APP_URL?.trim() || process.env.APP_ORIGIN?.trim() || ''
  if (configured) {
    try {
      const u = new URL(configured)
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return null
      return u.origin
    } catch {
      return null
    }
  }
  // Local PGlite
  if (!(process.env.DATABASE_URL?.trim())) {
    return 'http://127.0.0.1:3000'
  }
  // Free beta without APP_URL secret: known public address.
  if (FREE_BETA) return new URL(PUBLIC_APP_URL).origin
  return null
}

export function isHostedProduction(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim()) || process.env.NODE_ENV === 'production'
}

export function canMockEmail(): boolean {
  // Mock when no hosted DB, or during free beta without Resend.
  if (!(process.env.DATABASE_URL?.trim())) return true
  if (FREE_BETA && !(process.env.RESEND_API_KEY?.trim())) return true
  return false
}
