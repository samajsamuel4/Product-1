'use client'

import { FormEvent, useEffect, useState } from 'react'
import '../../app.css'

type Me = {
  email: string
  name: string
  company_name: string
  ico: string
  dic: string
  iban: string
  address: string
  plan: string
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
    setMsg('Profil uložený. Sídlo a IBAN sa použijú na PDF faktúre.')
  }

  if (!me) return <p className="muted">Načítavam…</p>

  return (
    <div>
      <h1 className="app-h1">Profil dodávateľa</h1>
      <p className="muted" style={{ marginBottom: '1rem' }}>
        Účet: {me.email} · plán {me.plan}
      </p>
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
          Sídlo / adresa
          <textarea
            rows={2}
            value={me.address || ''}
            onChange={(e) => setMe({ ...me, address: e.target.value })}
            placeholder="Ulica, PSČ mesto"
          />
        </label>
        {!String(me.address || '').trim() && (
          <p className="muted">Doplňte sídlo — na slovenskej faktúre má byť uvedené.</p>
        )}
        <label className="field">
          IČO
          <input value={me.ico} onChange={(e) => setMe({ ...me, ico: e.target.value })} />
        </label>
        <label className="field">
          DIČ
          <input value={me.dic} onChange={(e) => setMe({ ...me, dic: e.target.value })} />
        </label>
        <label className="field">
          IBAN
          <input value={me.iban} onChange={(e) => setMe({ ...me, iban: e.target.value })} />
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
