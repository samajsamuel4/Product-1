import { NextResponse } from 'next/server'
import { z } from 'zod'
import { sql } from '@/lib/db'
import { createSession, verifyPassword } from '@/lib/auth'

const schema = z.object({
  email: z.string().email(),
  password: z.string().min(1).max(200),
})

export async function POST(req: Request) {
  try {
    const body = schema.parse(await req.json())
    const email = body.email.trim().toLowerCase()
    const rows = await sql<{ id: string; password_hash: string }>(
      `select id, password_hash from users where email = $1`,
      [email],
    )
    const user = rows[0]
    if (!user || !(await verifyPassword(body.password, user.password_hash))) {
      return NextResponse.json({ ok: false, error: 'invalid_credentials' }, { status: 401 })
    }
    await createSession(user.id)
    return NextResponse.json({ ok: true })
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ ok: false, error: 'invalid' }, { status: 400 })
    }
    return NextResponse.json({ ok: false, error: 'server' }, { status: 500 })
  }
}
