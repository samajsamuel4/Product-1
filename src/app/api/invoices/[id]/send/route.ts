import { NextResponse } from 'next/server'
import { AuthError, requireUser } from '@/lib/auth'
import { getInvoice, updateInvoice, computeTotals } from '@/lib/invoice'
import { buildInvoicePdf } from '@/lib/pdf'
import { sendEmail } from '@/lib/email'
import { escapeHtml } from '@/lib/html'
import { isRateLimited } from '@/lib/rate-limit'
import { sql } from '@/lib/db'

type Ctx = { params: Promise<{ id: string }> }

export async function POST(_req: Request, ctx: Ctx) {
  try {
    const user = await requireUser()

    const verified = await sql<{ email_verified: boolean }>(
      `select coalesce(email_verified, false) as email_verified from users where id = $1`,
      [user.id],
    )
    if (!verified[0]?.email_verified) {
      return NextResponse.json({ error: 'email_unverified' }, { status: 403 })
    }

    // Stricter: 3 sends / hour / user.
    if (
      isRateLimited(`invoice-send:${user.id}`, user.id, {
        windowMs: 60 * 60 * 1000,
        max: 3,
      })
    ) {
      return NextResponse.json({ error: 'rate_limited' }, { status: 429 })
    }

    const { id } = await ctx.params
    const invoice = await getInvoice(user.id, id)
    if (!invoice) return NextResponse.json({ error: 'not_found' }, { status: 404 })
    if (!invoice.client_email) {
      return NextResponse.json({ error: 'missing_email' }, { status: 400 })
    }

    const pdf = await buildInvoicePdf(invoice, user)
    const totals = computeTotals(invoice.line_items, Number(invoice.vat_rate))
    const seller = escapeHtml(user.company_name || user.name || 'Invoice Copilot')
    const number = escapeHtml(invoice.number)
    const due = escapeHtml(invoice.due_date)
    const currency = escapeHtml(invoice.currency)
    const amount = totals.gross.toFixed(2)

    const result = await sendEmail({
      to: invoice.client_email,
      subject: `Faktúra ${invoice.number} / Invoice ${invoice.number}`,
      html: `<p>Dobrý deň,</p>
<p>v prílohe nájdete faktúru <strong>${number}</strong>
za ${amount} ${currency}.</p>
<p>Splatnosť: ${due}</p>
<p>${seller}</p>`,
      text: `Faktúra ${invoice.number} — ${amount} ${invoice.currency}`,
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
