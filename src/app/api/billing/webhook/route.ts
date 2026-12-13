import { NextResponse } from 'next/server'
import { getStripe } from '@/lib/stripe'
import { sql } from '@/lib/db'

export async function POST(req: Request) {
  const stripe = getStripe()
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim() ?? ''
  if (!stripe || !secret) {
    return NextResponse.json(
      { error: 'webhook_unavailable', message: 'Stripe webhook is not configured' },
      { status: 503 },
    )
  }

  const raw = await req.text()
  const sig = req.headers.get('stripe-signature') || ''
  let event
  try {
    event = stripe.webhooks.constructEvent(raw, sig, secret)
  } catch {
    return NextResponse.json({ error: 'invalid_signature' }, { status: 400 })
  }

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as {
      metadata?: { user_id?: string; plan?: string }
      subscription?: string | null
      customer?: string | null
      client_reference_id?: string | null
      payment_status?: string | null
    }
    const userId = session.metadata?.user_id || session.client_reference_id || ''
    const plan = session.metadata?.plan === 'studio' ? 'studio' : 'solo'
    const customerId =
      typeof session.customer === 'string' ? session.customer : session.customer || null

    if (userId && customerId) {
      const rows = await sql<{ id: string; stripe_customer_id: string | null }>(
        `select id, stripe_customer_id from users where id = $1`,
        [userId],
      )
      const user = rows[0]
      // Upgrade only when the Stripe customer matches this user (set at checkout).
      if (
        user &&
        user.stripe_customer_id &&
        user.stripe_customer_id === customerId
      ) {
        await sql(
          `update users set plan = $2, stripe_subscription_id = $3
           where id = $1 and stripe_customer_id = $4`,
          [userId, plan, session.subscription || null, customerId],
        )
      }
    }
  }

  return NextResponse.json({ received: true })
}
