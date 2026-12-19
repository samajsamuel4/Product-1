import { NextResponse } from 'next/server'
import { z } from 'zod'
import { AuthError, requireUser } from '@/lib/auth'
import { getInvoice, updateInvoice } from '@/lib/invoice'

const lineSchema = z.object({
  description: z.string().max(300),
  qty: z.number().positive().max(1e6),
  unit_price: z.number().min(0).max(1e9),
})

const patchSchema = z.object({
  client_name: z.string().min(1).max(200).optional(),
  client_email: z.string().email().max(200).optional(),
  client_ico: z.string().max(20).optional(),
  client_address: z.string().max(400).optional(),
  issue_date: z.string().optional(),
  due_date: z.string().optional(),
  vat_rate: z.union([z.literal(0), z.literal(20)]).optional(),
  notes: z.string().max(2000).optional(),
  source_text: z.string().max(20000).optional(),
  line_items: z.array(lineSchema).min(1).max(50).optional(),
  status: z.enum(['draft', 'sent', 'paid', 'overdue']).optional(),
})

type Ctx = { params: Promise<{ id: string }> }

export async function GET(_req: Request, ctx: Ctx) {
  try {
    const user = await requireUser()
    const { id } = await ctx.params
    const invoice = await getInvoice(user.id, id)
    if (!invoice) return NextResponse.json({ error: 'not_found' }, { status: 404 })
    return NextResponse.json(
      { invoice },
      { headers: { 'cache-control': 'private, no-store' } },
    )
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ error: 'server' }, { status: 500 })
  }
}

export async function PATCH(req: Request, ctx: Ctx) {
  try {
    const user = await requireUser()
    const { id } = await ctx.params
    const body = patchSchema.parse(await req.json())
    const invoice = await updateInvoice(user.id, id, body)
    if (!invoice) return NextResponse.json({ error: 'not_found' }, { status: 404 })
    return NextResponse.json({ invoice })
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
    }
    if (e instanceof Error && e.message === 'immutable') {
      return NextResponse.json({ error: 'immutable' }, { status: 409 })
    }
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: 'invalid' }, { status: 400 })
    }
    if (e instanceof Error && (e.message === 'invalid_dates' || e.message === 'due_before_issue')) {
      return NextResponse.json({ error: e.message }, { status: 400 })
    }
    return NextResponse.json({ error: 'server' }, { status: 500 })
  }
}
