import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { defineConfig, type Connect, type Plugin, type PreviewServer, type ViteDevServer } from 'vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const waitlistPath = path.join(__dirname, 'data', 'waitlist.json')

type WaitlistEntry = {
  email: string
  lang: string
  createdAt: string
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const RATE_WINDOW_MS = 60_000
const RATE_MAX = 5
const rateBuckets = new Map<string, number[]>()

function clientIp(req: IncomingMessage): string {
  const forwarded = req.headers['x-forwarded-for']
  if (typeof forwarded === 'string' && forwarded.length > 0) {
    return forwarded.split(',')[0]!.trim()
  }
  return req.socket.remoteAddress || 'unknown'
}

function isRateLimited(ip: string): boolean {
  const now = Date.now()
  const recent = (rateBuckets.get(ip) || []).filter((t) => now - t < RATE_WINDOW_MS)
  if (recent.length >= RATE_MAX) {
    rateBuckets.set(ip, recent)
    return true
  }
  recent.push(now)
  rateBuckets.set(ip, recent)
  return false
}

function ensureWaitlistFile(): WaitlistEntry[] {
  const dir = path.dirname(waitlistPath)
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  if (!fs.existsSync(waitlistPath)) {
    fs.writeFileSync(waitlistPath, '[]\n', 'utf8')
    return []
  }
  try {
    const raw = fs.readFileSync(waitlistPath, 'utf8')
    const parsed = JSON.parse(raw) as WaitlistEntry[]
    return Array.isArray(parsed) ? parsed : []
  } catch {
    return []
  }
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = ''
    let size = 0
    req.on('data', (chunk: Buffer | string) => {
      size += typeof chunk === 'string' ? chunk.length : chunk.length
      if (size > 4096) {
        reject(new Error('too_large'))
        req.destroy()
        return
      }
      body += chunk
    })
    req.on('end', () => resolve(body))
    req.on('error', reject)
  })
}

function json(res: ServerResponse, status: number, payload: Record<string, unknown>) {
  res.statusCode = status
  res.setHeader('Content-Type', 'application/json')
  res.setHeader('Cache-Control', 'no-store')
  res.end(JSON.stringify(payload))
}

function waitlistMiddleware(): Connect.NextHandleFunction {
  return (req, res, next) => {
    const url = req.url || ''
    // Never serve the on-disk waitlist store as a static asset.
    if (url.startsWith('/data/waitlist') || url === '/data/waitlist.json') {
      res.statusCode = 404
      res.end('Not found')
      return
    }

    if (!url.startsWith('/api/waitlist')) {
      next()
      return
    }

    // No GET dump / admin export — omit entirely for v1.
    if (req.method !== 'POST') {
      json(res, 405, { ok: false, error: 'method_not_allowed' })
      return
    }

    const ip = clientIp(req)
    if (isRateLimited(ip)) {
      json(res, 429, { ok: false, error: 'rate_limited' })
      return
    }

    void (async () => {
      try {
        const raw = await readBody(req)
        const data = JSON.parse(raw || '{}') as { email?: string; lang?: string }
        const email = (data.email || '').trim().toLowerCase()
        if (!email || !EMAIL_RE.test(email)) {
          json(res, 400, { ok: false, error: 'invalid_email' })
          return
        }

        const list = ensureWaitlistFile()
        if (list.some((e) => e.email === email)) {
          // No count, no entries — never return other emails.
          json(res, 200, { ok: true, duplicate: true })
          return
        }

        list.push({
          email,
          lang: data.lang === 'en' ? 'en' : 'sk',
          createdAt: new Date().toISOString(),
        })
        fs.writeFileSync(waitlistPath, JSON.stringify(list, null, 2) + '\n', 'utf8')
        json(res, 200, { ok: true, duplicate: false })
      } catch (err) {
        if (err instanceof Error && err.message === 'too_large') {
          json(res, 413, { ok: false, error: 'too_large' })
          return
        }
        json(res, 400, { ok: false, error: 'bad_request' })
      }
    })()
  }
}

function waitlistApi(): Plugin {
  return {
    name: 'waitlist-api',
    configureServer(server: ViteDevServer) {
      server.middlewares.use(waitlistMiddleware())
    },
    configurePreviewServer(server: PreviewServer) {
      server.middlewares.use(waitlistMiddleware())
    },
  }
}

export default defineConfig({
  plugins: [react(), waitlistApi()],
  publicDir: 'public',
  server: {
    host: '127.0.0.1',
    port: 5173,
    fs: {
      // Keep project data/ out of Vite's static file serving.
      deny: ['**/data/**'],
    },
  },
  preview: {
    host: '127.0.0.1',
    port: 5173,
  },
})
