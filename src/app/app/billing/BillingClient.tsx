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
        Free beta — zatiaľ všetko zadarmo
      </p>
      <div className="panel">
        <p className="sample-banner">
          Verejná free beta: bez karty, bez limitu faktúr. Platené Solo/Studio zapneme neskôr.
        </p>
        {me && (
          <p>
            Aktuálne: <strong>free beta</strong> · {me.invoices_this_month} faktúr tento mesiac
          </p>
        )}
        <p className="ok" style={{ marginTop: '0.75rem' }}>
          Ďakujeme, že skúšaš produkt — napíš spätnú väzbu Samuelovi.
        </p>
      </div>
    </div>
  )
}
