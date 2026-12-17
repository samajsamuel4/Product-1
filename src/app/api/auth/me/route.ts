import { NextResponse } from 'next/server'
import { getCurrentUser, planLimit, isTrialActive } from '@/lib/auth'
import { countInvoicesThisMonth } from '@/lib/invoice'
import { canMockEmail } from '@/lib/app-url'

/** Public delivery mode only — never expose API keys or from-address secrets. */
function emailDeliveryMode(): 'resend' | 'mock' | 'unavailable' {
  if (process.env.RESEND_API_KEY?.trim()) return 'resend'
  if (canMockEmail()) return 'mock'
  return 'unavailable'
}

export async function GET() {
  const user = await getCurrentUser()
  if (!user) {
    return NextResponse.json({ user: null }, { headers: { 'cache-control': 'private, no-store' } })
  }
  const used = await countInvoicesThisMonth(user.id)
  return NextResponse.json(
    {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        company_name: user.company_name,
        ico: user.ico,
        dic: user.dic,
        iban: user.iban,
        plan: user.plan,
        trial_ends_at: user.trial_ends_at,
        trial_active: isTrialActive(user),
        invoices_this_month: used,
        invoice_limit: planLimit(user.plan),
        email_delivery: emailDeliveryMode(),
      },
    },
    { headers: { 'cache-control': 'private, no-store' } },
  )
}
