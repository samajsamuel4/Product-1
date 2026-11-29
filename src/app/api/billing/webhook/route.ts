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
    }
    const userId = session.metadata?.user_id
    const plan = session.metadata?.plan === 'studio' ? 'studio' : 'solo'
    if (userId) {
      await sql(
        `update users set plan = $2, stripe_subscription_id = $3, stripe_customer_id = coalesce($4, stripe_customer_id)
         where id = $1`,
        [userId, plan, session.subscription || null, session.customer || null],
      )
    }
  }

  return NextResponse.json({ received: true })
}
