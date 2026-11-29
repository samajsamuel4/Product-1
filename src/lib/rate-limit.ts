type Bucket = Map<string, number[]>

const buckets = new Map<string, Bucket>()

function clientKey(req: Request, extra = ''): string {
  const real = req.headers.get('x-real-ip')?.trim()
  const cf = req.headers.get('cf-connecting-ip')?.trim()
  const ip = real || cf || 'unknown'
  return `${ip}:${extra}`
}

/** Sliding-window rate limit. Returns true when the caller should be blocked. */
export function isRateLimited(
  scope: string,
  key: string,
  opts: { windowMs: number; max: number },
): boolean {
  let bucket = buckets.get(scope)
  if (!bucket) {
    bucket = new Map()
    buckets.set(scope, bucket)
  }
  const now = Date.now()
  const recent = (bucket.get(key) || []).filter((t) => now - t < opts.windowMs)
  if (recent.length >= opts.max) {
    bucket.set(key, recent)
    return true
  }
  recent.push(now)
  bucket.set(key, recent)
  return false
}

export function rateLimitRequest(
  scope: string,
  req: Request,
  opts: { windowMs: number; max: number },
  extra = '',
): boolean {
  return isRateLimited(scope, clientKey(req, extra), opts)
}
