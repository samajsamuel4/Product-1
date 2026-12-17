'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import '../../app.css'

type Me = {
  plan: string
  trial_ends_at: string
  trial_active: boolean
  invoices_this_month: number
  invoice_limit: number
}

const laterPlans = [
  {
    id: 'solo',
    name: 'Solo',
    price: '9 € / mesiac',
    detail: 'Do 15 faktúr mesačne · remindery pred splatnosťou',
  },
  {
    id: 'studio',
    name: 'Studio',
    price: '19 € / mesiac',
    detail: 'Do 60 faktúr mesačne · pre malé tímy a agentúry',
  },
] as const

export default function BillingClient() {
  const params = useSearchParams()
  const [me, setMe] = useState<Me | null>(null)

  useEffect(() => {
    void (async () => {
      const res = await fetch('/api/auth/me')
      const data = await res.json()
      if (data.user) setMe(data.user)
    })()
  }, [params])

  return (
    <div>
      <h1 className="app-h1">Plán</h1>
      <p className="muted" style={{ marginBottom: '1rem' }}>
        Free beta teraz · Solo / Studio neskôr
      </p>

      <div className="panel" style={{ marginBottom: '1rem' }}>
        <p className="sample-banner">
          <strong>Teraz (free beta):</strong> bez karty, bez mesačného limitu. Draft → PDF → e-mail
          klientovi je súčasťou bety — nie platený add-on.
        </p>
        {me && (
          <p>
            Váš účet: <strong>free beta</strong> · {me.invoices_this_month} faktúr tento mesiac · bez
            plateného limitu
          </p>
        )}
        <p className="muted" style={{ marginTop: '0.75rem' }}>
          Checkout Stripe zatiaľ nie je zapnutý. Keď beta skončí, Solo/Studio sa zapnú tu — do vtedy
          nič neplatíte.
        </p>
        <p style={{ marginTop: '0.75rem' }}>
          <Link className="btn btn-primary" href="/app/new">
            Vytvoriť faktúru
          </Link>
        </p>
      </div>

      <div className="panel">
        <h2 style={{ margin: '0 0 0.5rem', fontSize: '1.1rem', letterSpacing: '-0.02em' }}>
          Čo príde neskôr
        </h2>
        <p className="muted" style={{ marginBottom: '1rem' }}>
          Platené plány zachovajú dnešný flow a pridajú limity + remindery. Ceny sú orientačné.
        </p>
        <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
          {laterPlans.map((plan) => (
            <li
              key={plan.id}
              style={{
                padding: '0.85rem 0',
                borderTop: '1px solid var(--line)',
              }}
            >
              <strong>{plan.name}</strong>
              <span className="muted"> · {plan.price}</span>
              <p className="muted" style={{ marginTop: '0.25rem' }}>
                {plan.detail}
              </p>
            </li>
          ))}
        </ul>
        <p className="ok" style={{ marginTop: '0.75rem' }}>
          Spätná väzba rozhodne, kedy beta skončí — napíš Samuelovi, čo ti chýba.
        </p>
      </div>
    </div>
  )
}
