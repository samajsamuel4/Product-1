import { NextResponse } from 'next/server'
import { AuthError, requireUser } from '@/lib/auth'
import { getInvoice, updateInvoice, computeTotals } from '@/lib/invoice'
import { buildInvoicePdf } from '@/lib/pdf'
import { sendEmail } from '@/lib/email'

type Ctx = { params: Promise<{ id: string }> }

export async function POST(_req: Request, ctx: Ctx) {
  try {
    const user = await requireUser()
    const { id } = await ctx.params
    const invoice = await getInvoice(user.id, id)
    if (!invoice) return NextResponse.json({ error: 'not_found' }, { status: 404 })
    if (!invoice.client_email) {
      return NextResponse.json({ error: 'missing_email' }, { status: 400 })
    }

    const pdf = await buildInvoicePdf(invoice, user)
    const totals = computeTotals(invoice.line_items, Number(invoice.vat_rate))
    const result = await sendEmail({
      to: invoice.client_email,
      subject: `Faktúra ${invoice.number} / Invoice ${invoice.number}`,
      html: `<p>Dobrý deň,</p>
<p>v prílohe nájdete faktúru <strong>${invoice.number}</strong>
za ${totals.gross.toFixed(2)} ${invoice.currency}.</p>
<p>Splatnosť: ${invoice.due_date}</p>
<p>${user.company_name || user.name || 'Invoice Copilot'}</p>`,
      text: `Faktúra ${invoice.number} — ${totals.gross.toFixed(2)} ${invoice.currency}`,
      attachments: [{ filename: `faktura-${invoice.number}.pdf`, content: pdf }],
    })

    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: 502 })
    }

    const updated = await updateInvoice(user.id, id, { status: 'sent' })
    return NextResponse.json({
      ok: true,
      mocked: result.mocked,
      invoice: updated,
    })
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
    }
    return NextResponse.json({ error: 'server' }, { status: 500 })
  }
}
