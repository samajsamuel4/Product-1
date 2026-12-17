import { AuthError, requireUser } from '@/lib/auth'
import { getInvoice } from '@/lib/invoice'
import { buildInvoicePdf } from '@/lib/pdf'
import { isRateLimited } from '@/lib/rate-limit'

type Ctx = { params: Promise<{ id: string }> }

export async function GET(_req: Request, ctx: Ctx) {
  try {
    const user = await requireUser()
    if (
      await isRateLimited('invoice-pdf', user.id, {
        windowMs: 60_000,
        max: 30,
      })
    ) {
      return new Response(JSON.stringify({ error: 'rate_limited' }), {
        status: 429,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    const { id } = await ctx.params
    const invoice = await getInvoice(user.id, id)
    if (!invoice) return new Response('Not found', { status: 404 })
    const pdf = await buildInvoicePdf(invoice, user)
    const safeNumber = invoice.number.replace(/[^\w.-]+/g, '_')
    return new Response(new Uint8Array(pdf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="faktura-${safeNumber}.pdf"`,
        'Cache-Control': 'private, no-store',
        'X-Invoice-Status': invoice.status,
      },
    })
  } catch (e) {
    if (e instanceof AuthError) return new Response('Unauthorized', { status: 401 })
    return new Response('Server error', { status: 500 })
  }
}
