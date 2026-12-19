import { NextResponse } from 'next/server'
import { z } from 'zod'
import { AuthError, requireUser } from '@/lib/auth'
import { getInvoice, updateInvoice, computeTotals } from '@/lib/invoice'
import { buildInvoicePdf } from '@/lib/pdf'
import { sendEmail } from '@/lib/email'
import { escapeHtml } from '@/lib/html'
import { isRateLimited } from '@/lib/rate-limit'
import { sql } from '@/lib/db'
import { isHostedProduction } from '@/lib/app-url'

type Ctx = { params: Promise<{ id: string }> }

const emailSchema = z.string().email().max(200)

export async function POST(_req: Request, ctx: Ctx) {
  try {
    const user = await requireUser()
    const hasResend = Boolean(process.env.RESEND_API_KEY?.trim())

    // Hosted: only deliver through Resend after inbox proof.
    // Local without Resend may mock; hosted without Resend cannot send.
    if (isHostedProduction() && !hasResend) {
      return NextResponse.json({ error: 'email_unavailable' }, { status: 503 })
    }

    const verified = await sql<{ email_verified: boolean }>(
      `select coalesce(email_verified, false) as email_verified from users where id = $1`,
      [user.id],
    )
    if (!verified[0]?.email_verified) {
      return NextResponse.json({ error: 'email_unverified' }, { status: 403 })
    }

    if (
      await isRateLimited(`invoice-send`, user.id, {
        windowMs: 60 * 60 * 1000,
        max: 3,
      })
    ) {
      return NextResponse.json({ error: 'rate_limited' }, { status: 429 })
    }

    // Global cap when using the shared Resend quota.
    if (
      hasResend &&
      (await isRateLimited('invoice-send-global', 'all', {
        windowMs: 60 * 60 * 1000,
        max: 40,
      }))
    ) {
      return NextResponse.json({ error: 'rate_limited' }, { status: 429 })
    }

    const { id } = await ctx.params
    const invoice = await getInvoice(user.id, id)
    if (!invoice) return NextResponse.json({ error: 'not_found' }, { status: 404 })
    if (invoice.status === 'paid') {
      return NextResponse.json({ error: 'already_paid' }, { status: 409 })
    }

    const parsedEmail = emailSchema.safeParse(invoice.client_email?.trim().toLowerCase() || '')
    if (!parsedEmail.success) {
      return NextResponse.json({ error: 'missing_email' }, { status: 400 })
    }
    const clientEmail = parsedEmail.data

    // Do not allow using the product From-address path to mail the account's own
    // unverified-looking mass targets beyond a normal client inbox.
    if (clientEmail.endsWith('.local') || clientEmail.endsWith('@example.com')) {
      return NextResponse.json({ error: 'invalid_recipient' }, { status: 400 })
    }

    const pdf = await buildInvoicePdf(invoice, user)
    const totals = computeTotals(invoice.line_items, Number(invoice.vat_rate))
    const seller = escapeHtml(user.company_name || user.name || 'Invoice Copilot')
    const number = escapeHtml(invoice.number)
    const due = escapeHtml(invoice.due_date)
    const currency = escapeHtml(invoice.currency)
    const amount = totals.gross.toFixed(2)

    const result = await sendEmail({
      to: clientEmail,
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
    if (e instanceof Error && e.message === 'immutable') {
      return NextResponse.json({ error: 'already_paid' }, { status: 409 })
    }
    return NextResponse.json({ error: 'server' }, { status: 500 })
  }
}
