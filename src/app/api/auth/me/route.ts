import { NextResponse } from 'next/server'
import { getCurrentUser, planLimit, isTrialActive } from '@/lib/auth'
import { countInvoicesThisMonth } from '@/lib/invoice'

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
        email_verified: user.email_verified,
      },
    },
    { headers: { 'cache-control': 'private, no-store' } },
  )
}
