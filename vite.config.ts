import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { defineConfig, type Plugin } from 'vite'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const waitlistPath = path.join(__dirname, 'data', 'waitlist.json')

type WaitlistEntry = {
  email: string
  lang: string
  createdAt: string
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

function waitlistApi(): Plugin {
  return {
    name: 'waitlist-api',
    configureServer(server) {
      server.middlewares.use('/api/waitlist', (req, res, next) => {
        if (req.method === 'GET') {
          const list = ensureWaitlistFile()
          res.setHeader('Content-Type', 'application/json')
          res.end(JSON.stringify({ count: list.length, entries: list }))
          return
        }

        if (req.method === 'POST') {
          let body = ''
          req.on('data', (chunk) => {
            body += chunk
          })
          req.on('end', () => {
            try {
              const data = JSON.parse(body || '{}') as {
                email?: string
                lang?: string
              }
              const email = (data.email || '').trim().toLowerCase()
              if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                res.statusCode = 400
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ ok: false, error: 'invalid_email' }))
                return
              }

              const list = ensureWaitlistFile()
              if (list.some((e) => e.email === email)) {
                res.setHeader('Content-Type', 'application/json')
                res.end(JSON.stringify({ ok: true, duplicate: true, count: list.length }))
                return
              }

              list.push({
                email,
                lang: data.lang === 'en' ? 'en' : 'sk',
                createdAt: new Date().toISOString(),
              })
              fs.writeFileSync(waitlistPath, JSON.stringify(list, null, 2) + '\n', 'utf8')
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ ok: true, duplicate: false, count: list.length }))
            } catch {
              res.statusCode = 400
              res.setHeader('Content-Type', 'application/json')
              res.end(JSON.stringify({ ok: false, error: 'bad_request' }))
            }
          })
          return
        }

        next()
      })
    },
  }
}

export default defineConfig({
  plugins: [react(), waitlistApi()],
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
})
