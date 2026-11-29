'use client'

import { FormEvent, Suspense, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import '../app.css'

function SetPasswordForm() {
  const router = useRouter()
  const params = useSearchParams()
  const token = params.get('token') || ''
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [error, setError] = useState(token ? '' : 'Chýba overovací token.')
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (password !== password2) {
      setError('Heslá sa nezhodujú.')
      return
    }
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/auth/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, password }),
      })
      const data = await res.json()
      if (!res.ok || !data.ok) {
        setError(
          data.error === 'invalid_token'
            ? 'Neplatný alebo expirovaný odkaz.'
            : data.error === 'email_taken'
              ? 'Tento e-mail už má overený účet.'
              : data.error === 'rate_limited'
                ? 'Príliš veľa pokusov.'
                : 'Skúste znova.',
        )
        return
      }
      router.push('/app')
      router.refresh()
    } catch {
      setError('Skúste znova.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card">
        <p className="muted" style={{ marginBottom: '0.35rem' }}>
          <Link href="/login">← Prihlásenie</Link>
        </p>
        <h1>Nastaviť heslo</h1>
        <p className="muted">E-mail je overený až po nastavení hesla. Heslo min. 8 znakov.</p>
        <form className="stack" onSubmit={onSubmit}>
          <label className="field">
            Heslo
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <label className="field">
            Heslo znova
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password2}
              onChange={(e) => setPassword2(e.target.value)}
            />
          </label>
          {error && <p className="err">{error}</p>}
          <button className="btn btn-primary" disabled={loading || !token} type="submit">
            {loading ? '…' : 'Dokončiť registráciu'}
          </button>
        </form>
      </div>
    </div>
  )
}

export default function SetPasswordPage() {
  return (
    <Suspense fallback={<div className="auth-wrap">Načítavam…</div>}>
      <SetPasswordForm />
    </Suspense>
  )
}
