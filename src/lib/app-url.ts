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
  // Local-only fallback when not on hosted Postgres.
  if (!(process.env.DATABASE_URL?.trim())) {
    return 'http://127.0.0.1:3000'
  }
  return null
}

export function isHostedProduction(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim()) || process.env.NODE_ENV === 'production'
}

export function canMockEmail(): boolean {
  // Mock mail only off hosted production DB.
  return !process.env.DATABASE_URL?.trim()
}
