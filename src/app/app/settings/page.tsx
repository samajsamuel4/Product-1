'use client'

import { FormEvent, useEffect, useState } from 'react'
import '../../app.css'

type EmailDelivery = 'resend' | 'mock' | 'unavailable'

type Me = {
  email: string
  name: string
  company_name: string
  ico: string
  dic: string
  iban: string
  plan: string
  email_delivery?: EmailDelivery
}

function emailDeliveryCopy(mode: EmailDelivery | undefined): { title: string; body: string } {
  if (mode === 'resend') {
    return {
      title: 'E-mail klientovi: Resend je nastavený',
      body: 'Faktúry sa posielajú cez Resend. PDF stále môžeš stiahnuť kedykoľvek.',
    }
  }
  if (mode === 'mock') {
    return {
      title: 'E-mail klientovi: sample / mock mód',
      body: 'RESEND_API_KEY nie je nastavený — odoslanie je len sample. PDF funguje. Pre ostré maily viaž Resend (+ EMAIL_FROM) v secrets.',
    }
  }
  return {
    title: 'E-mail klientovi: nedostupný',
    body: 'Na tomto hostingu chýba Resend a mock nie je povolený. Stiahni PDF alebo nastav RESEND_API_KEY / EMAIL_FROM.',
  }
}

export default function SettingsPage() {
  const [me, setMe] = useState<Me | null>(null)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  useEffect(() => {
    void (async () => {
      const res = await fetch('/api/auth/me')
      const data = await res.json()
      if (data.user) setMe(data.user)
    })()
  }, [])

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!me) return
    setMsg('')
    setErr('')
    const res = await fetch('/api/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(me),
    })
    if (!res.ok) {
      setErr('Uloženie zlyhalo.')
      return
    }
    setMsg('Profil uložený. IBAN sa použije v QR platbe na PDF.')
  }

  if (!me) return <p className="muted">Načítavam…</p>

  const delivery = emailDeliveryCopy(me.email_delivery)

  return (
    <div>
      <h1 className="app-h1">Profil dodávateľa</h1>
      <p className="muted" style={{ marginBottom: '1rem' }}>
        Účet: {me.email} · free beta
      </p>

      <div className="panel" style={{ marginBottom: '1rem' }}>
        <p style={{ margin: 0, fontWeight: 600, letterSpacing: '-0.02em' }}>{delivery.title}</p>
        <p className="muted" style={{ marginTop: '0.35rem' }}>
          {delivery.body}
        </p>
      </div>

      <form className="panel stack" onSubmit={onSubmit}>
        <label className="field">
          Meno
          <input value={me.name} onChange={(e) => setMe({ ...me, name: e.target.value })} />
        </label>
        <label className="field">
          Firma
          <input
            value={me.company_name}
            onChange={(e) => setMe({ ...me, company_name: e.target.value })}
          />
        </label>
        <label className="field">
          IČO
          <input value={me.ico} onChange={(e) => setMe({ ...me, ico: e.target.value })} />
        </label>
        <label className="field">
          DIČ
          <input value={me.dic} onChange={(e) => setMe({ ...me, dic: e.target.value })} />
        </label>
        <label className="field">
          IBAN (pre QR platbu na PDF)
          <input
            value={me.iban}
            onChange={(e) => setMe({ ...me, iban: e.target.value })}
            placeholder="SK…"
            autoComplete="off"
          />
        </label>
        {msg && <p className="ok">{msg}</p>}
        {err && <p className="err">{err}</p>}
        <button className="btn btn-primary" type="submit">
          Uložiť
        </button>
      </form>
    </div>
  )
}
