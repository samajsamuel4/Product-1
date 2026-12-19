import { NextResponse } from 'next/server'
import { z } from 'zod'
import { AuthError, requireUser } from '@/lib/auth'
import { sql } from '@/lib/db'

const schema = z.object({
  name: z.string().max(120).optional(),
  company_name: z.string().max(200).optional(),
  ico: z.string().max(20).optional(),
  dic: z.string().max(20).optional(),
  iban: z.string().max(40).optional(),
  address: z.string().max(400).optional(),
})

export async function PATCH(req: Request) {
  try {
    const user = await requireUser()
    const body = schema.parse(await req.json())
    await sql(
      `update users set
        name = coalesce($2, name),
        company_name = coalesce($3, company_name),
        ico = coalesce($4, ico),
        dic = coalesce($5, dic),
        iban = coalesce($6, iban),
        address = coalesce($7, address)
       where id = $1`,
      [
        user.id,
        body.name ?? null,
        body.company_name ?? null,
        body.ico ?? null,
        body.dic ?? null,
        body.iban?.replace(/\s/g, '').toUpperCase() ?? null,
        body.address ?? null,
      ],
    )
    return NextResponse.json({ ok: true })
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ ok: false, error: 'unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ ok: false, error: 'invalid' }, { status: 400 })
  }
}
