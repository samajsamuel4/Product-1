import Stripe from 'stripe'

export function getStripe(): Stripe | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim() ?? ''
  if (!key) return null
  return new Stripe(key)
}

export function priceIdForPlan(plan: 'solo' | 'studio'): string | null {
  if (plan === 'solo') return process.env.STRIPE_PRICE_SOLO?.trim() || null
  return process.env.STRIPE_PRICE_STUDIO?.trim() || null
}

export const PLAN_META = {
  solo: { name: 'Solo', eur: 9, limit: 15 },
  studio: { name: 'Studio', eur: 19, limit: 60 },
} as const
