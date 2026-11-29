import { AuthError, requireUser } from '@/lib/auth'
import { getInvoice } from '@/lib/invoice'
import { buildInvoicePdf } from '@/lib/pdf'

type Ctx = { params: Promise<{ id: string }> }

export async function GET(_req: Request, ctx: Ctx) {
  try {
    const user = await requireUser()
    const { id } = await ctx.params
    const invoice = await getInvoice(user.id, id)
    if (!invoice) return new Response('Not found', { status: 404 })
    const pdf = await buildInvoicePdf(invoice, user)
    return new Response(new Uint8Array(pdf), {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename="faktura-${invoice.number}.pdf"`,
        'Cache-Control': 'private, no-store',
      },
    })
  } catch (e) {
    if (e instanceof AuthError) return new Response('Unauthorized', { status: 401 })
    return new Response('Server error', { status: 500 })
  }
}
