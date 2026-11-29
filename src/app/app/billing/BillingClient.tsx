'use client'

import { useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import '../../app.css'

type Me = {
  plan: string
  trial_ends_at: string
  trial_active: boolean
  invoices_this_month: number
  invoice_limit: number
}

export default function BillingClient() {
  const params = useSearchParams()
  const [me, setMe] = useState<Me | null>(null)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => {
    if (params.get('success')) setMsg('Predplatné aktivované (alebo sample upgrade).')
    if (params.get('canceled')) setErr('Checkout zrušený.')
    void (async () => {
      const res = await fetch('/api/auth/me')
      const data = await res.json()
      if (data.user) setMe(data.user)
    })()
  }, [params])

  async function checkout(plan: 'solo' | 'studio') {
    setErr('')
    setMsg('')
    const res = await fetch('/api/billing/checkout', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan }),
    })
    const data = await res.json()
    if (!res.ok) {
      setErr('Checkout zlyhal.')
      return
    }
    if (data.mocked) {
      setMsg(data.message || 'Sample upgrade hotový.')
      const meRes = await fetch('/api/auth/me')
      const meData = await meRes.json()
      if (meData.user) setMe(meData.user)
      return
    }
    if (data.url) window.location.href = data.url
  }

  return (
    <div>
      <h1 className="app-h1">Plán</h1>
      <p className="muted" style={{ marginBottom: '1rem' }}>
        Solo 9 € · Studio 19 € · trial 14 dní
      </p>
      <div className="panel">
        <p className="sample-banner">
          Stripe beží v sample móde, kým nenastavíte STRIPE_SECRET_KEY a price ID v Cursor Secrets.
        </p>
        {me && (
          <p>
            Aktuálne: <strong>{me.plan}</strong> · {me.invoices_this_month}/{me.invoice_limit} faktúr
            tento mesiac
            {me.plan === 'trial' ? ` · trial do ${String(me.trial_ends_at).slice(0, 10)}` : ''}
          </p>
        )}
        {msg && <p className="ok">{msg}</p>}
        {err && <p className="err">{err}</p>}
        <div className="row" style={{ marginTop: '1rem' }}>
          <button className="btn btn-primary" type="button" onClick={() => checkout('solo')}>
            Solo — 9 €/mes.
          </button>
          <button className="btn btn-ghost" type="button" onClick={() => checkout('studio')}>
            Studio — 19 €/mes.
          </button>
        </div>
      </div>
    </div>
  )
}
