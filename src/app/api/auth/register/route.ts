import { NextResponse } from 'next/server'
import { z } from 'zod'
import { sql, newId } from '@/lib/db'
import { createSession, hashPassword } from '@/lib/auth'

const schema = z.object({
  email: z.string().email().max(200),
  password: z.string().min(8).max(200),
  name: z.string().max(120).optional(),
  company_name: z.string().max(200).optional(),
})

export async function POST(req: Request) {
  try {
    const body = schema.parse(await req.json())
    const email = body.email.trim().toLowerCase()
    const existing = await sql(`select id from users where email = $1`, [email])
    if (existing[0]) {
      return NextResponse.json({ ok: false, error: 'email_taken' }, { status: 409 })
    }
    const id = newId()
    const password_hash = await hashPassword(body.password)
    await sql(
      `insert into users (id, email, password_hash, name, company_name)
       values ($1, $2, $3, $4, $5)`,
      [id, email, password_hash, body.name?.trim() || '', body.company_name?.trim() || ''],
    )
    await createSession(id)
    return NextResponse.json({ ok: true })
  } catch (e) {
    if (e instanceof z.ZodError) {
      return NextResponse.json({ ok: false, error: 'invalid' }, { status: 400 })
    }
    return NextResponse.json({ ok: false, error: 'server' }, { status: 500 })
  }
}
