import { NextResponse } from 'next/server'
import { z } from 'zod'
import { AuthError, requireUser } from '@/lib/auth'
import { getStripe, priceIdForPlan } from '@/lib/stripe'
import { sql } from '@/lib/db'
import { getAppOrigin } from '@/lib/app-url'

const schema = z.object({
  plan: z.enum(['solo', 'studio']),
})

export async function POST(req: Request) {
  try {
    const user = await requireUser()
    const { plan } = schema.parse(await req.json())
    const stripe = getStripe()
    const origin = getAppOrigin()
    if (!origin) {
      return NextResponse.json(
        { error: 'app_url_unset', message: 'APP_URL must be configured' },
        { status: 503 },
      )
    }

    if (!stripe) {
      return NextResponse.json(
        { error: 'billing_unavailable', message: 'Stripe is not configured' },
        { status: 503 },
      )
    }

    const price = priceIdForPlan(plan)
    if (!price) {
      return NextResponse.json({ error: 'price_not_configured' }, { status: 503 })
    }

    let customerId = user.stripe_customer_id
    if (!customerId) {
      const customer = await stripe.customers.create({
        email: user.email,
        metadata: { user_id: user.id },
      })
      customerId = customer.id
      await sql(`update users set stripe_customer_id = $2 where id = $1`, [user.id, customerId])
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      customer: customerId,
      client_reference_id: user.id,
      line_items: [{ price, quantity: 1 }],
      success_url: `${origin}/app/billing?success=1`,
      cancel_url: `${origin}/app/billing?canceled=1`,
      metadata: { user_id: user.id, plan },
    })

    return NextResponse.json({ ok: true, url: session.url })
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
    }
    if (e instanceof z.ZodError) {
      return NextResponse.json({ error: 'invalid' }, { status: 400 })
    }
    return NextResponse.json({ error: 'server' }, { status: 500 })
  }
}
