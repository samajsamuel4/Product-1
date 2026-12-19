import { NextResponse } from 'next/server'
import { z } from 'zod'
import { AuthError, requireUser } from '@/lib/auth'
import { createInvoice, listInvoices } from '@/lib/invoice'

const lineSchema = z.object({
  description: z.string().max(300),
  qty: z.number().positive().max(1e6),
  unit_price: z.number().min(0).max(1e9),
})

const createSchema = z.object({
  client_name: z.string().min(1).max(200),
  client_email: z.string().email().max(200),
  client_ico: z.string().max(20).optional(),
  client_address: z.string().max(400).optional(),
  issue_date: z.string().optional(),
  due_date: z.string().optional(),
  vat_rate: z.union([z.literal(0), z.literal(20)]).optional(),
  notes: z.string().max(2000).optional(),
  source_text: z.string().max(20000).optional(),
  line_items: z.array(lineSchema).min(1).max(50),
})

export async function GET() {
  try {
    const user = await requireUser()
    const invoices = await listInvoices(user.id)
    return NextResponse.json(
      { invoices },
      { headers: { 'cache-control': 'private, no-store' } },
    )
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ error: 'server' }, { status: 500 })
  }
}

export async function POST(req: Request) {
  try {
    const user = await requireUser()
    const body = createSchema.parse(await req.json())
    const invoice = await createInvoice(user, body)
    return NextResponse.json({ invoice }, { status: 201 })
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
    }
    if (e instanceof Error && (e.message === 'plan_limit' || e.message === 'trial_expired')) {
      return NextResponse.json({ error: e.message }, { status: 402 })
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
