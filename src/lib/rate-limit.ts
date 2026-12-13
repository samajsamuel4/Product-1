import { sql } from '@/lib/db'

function clientKey(req: Request, extra = ''): string {
  const real = req.headers.get('x-real-ip')?.trim()
  const cf = req.headers.get('cf-connecting-ip')?.trim()
  const ip = real || cf || 'unknown'
  return `${ip}:${extra}`
}

/**
 * Sliding fixed-window rate limit backed by Postgres (shared across instances).
 * Returns true when the caller should be blocked.
 */
export async function isRateLimited(
  scope: string,
  key: string,
  opts: { windowMs: number; max: number },
): Promise<boolean> {
  const windowId = Math.floor(Date.now() / Math.max(1, opts.windowMs))
  const rows = await sql<{ count: number }>(
    `insert into rate_limit_buckets (scope, key, window_id, count)
     values ($1, $2, $3, 1)
     on conflict (scope, key, window_id)
     do update set count = rate_limit_buckets.count + 1
     returning count`,
    [scope, key, windowId],
  )
  const count = Number(rows[0]?.count ?? 0)
  // Opportunistic cleanup of old windows (best-effort).
  if (count === 1 && windowId % 17 === 0) {
    void sql(`delete from rate_limit_buckets where window_id < $1`, [windowId - 50]).catch(() => {})
  }
  return count > opts.max
}

export async function rateLimitRequest(
  scope: string,
  req: Request,
  opts: { windowMs: number; max: number },
  extra = '',
): Promise<boolean> {
  return isRateLimited(scope, clientKey(req, extra), opts)
}
