import { NextResponse } from 'next/server'
import { AuthError, requireUser } from '@/lib/auth'
import { extractFromText } from '@/lib/extract'
import { isRateLimited } from '@/lib/rate-limit'

export async function POST(req: Request) {
  try {
    const user = await requireUser()
    if (isRateLimited(`extract:${user.id}`, user.id, { windowMs: 60_000, max: 20 })) {
      return NextResponse.json({ error: 'rate_limited' }, { status: 429 })
    }

    const contentType = req.headers.get('content-type') || ''

    if (contentType.includes('multipart/form-data')) {
      const form = await req.formData()
      const file = form.get('file')
      const textField = form.get('text')
      let text = typeof textField === 'string' ? textField : ''

      if (file && typeof file !== 'string' && file.size > 0) {
        if (file.size > 5_000_000) {
          return NextResponse.json({ error: 'too_large' }, { status: 413 })
        }
        const buf = Buffer.from(await file.arrayBuffer())
        if (file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf')) {
          try {
            const mod = (await import('pdf-parse')) as unknown as {
              default?: (b: Buffer) => Promise<{ text: string }>
            } & ((b: Buffer) => Promise<{ text: string }>)
            const pdfParse = mod.default || mod
            const parsed = await pdfParse(buf)
            text = `${text}\n${parsed.text}`.trim()
          } catch {
            text = `${text}\n`.trim()
            if (!text) {
              return NextResponse.json({ error: 'pdf_parse_failed' }, { status: 422 })
            }
          }
        } else {
          text = `${text}\n${buf.toString('utf8')}`.trim()
        }
      }

      if (!text) return NextResponse.json({ error: 'empty' }, { status: 400 })
      return NextResponse.json({ draft: extractFromText(text), source_text: text })
    }

    const body = (await req.json()) as { text?: string }
    const text = (body.text || '').trim()
    if (!text) return NextResponse.json({ error: 'empty' }, { status: 400 })
    if (text.length > 50_000) return NextResponse.json({ error: 'too_large' }, { status: 413 })
    return NextResponse.json({ draft: extractFromText(text), source_text: text })
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ error: 'server' }, { status: 500 })
  }
}
