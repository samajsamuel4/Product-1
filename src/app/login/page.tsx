'use client'

import { FormEvent, useState } from 'react'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { Suspense } from 'react'
import '../app.css'

function LoginForm() {
  const router = useRouter()
  const params = useSearchParams()
  const [mode, setMode] = useState<'login' | 'register'>('register')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [company, setCompany] = useState('')
  const [error, setError] = useState(
    params.get('error') === 'invalid_token' ? 'Neplatný alebo expirovaný overovací odkaz.' : '',
  )
  const [info, setInfo] = useState('')
  const [localVerify, setLocalVerify] = useState('')
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError('')
    setInfo('')
    setLocalVerify('')
    try {
      const res = await fetch(mode === 'login' ? '/api/auth/login' : '/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email,
          password,
          name,
          company_name: company,
        }),
      })
      const data = await res.json()
      if (!res.ok || !data.ok) {
        setError(
          data.error === 'email_taken'
            ? 'Tento e-mail už existuje.'
            : data.error === 'invalid_credentials'
              ? 'Nesprávny e-mail alebo heslo.'
              : data.error === 'email_unverified'
                ? 'Najprv overte e-mail (odkaz v správe).'
                : data.error === 'rate_limited'
                  ? 'Príliš veľa pokusov. Skúste o chvíľu.'
                  : data.error === 'email_unavailable' || data.error === 'app_url_unset'
                    ? 'Registrácia vyžaduje nastavený e-mail (Resend) a APP_URL.'
                    : 'Skúste znova.',
        )
        return
      }
      if (data.needs_verification) {
        setInfo(
          data.email_mocked
            ? 'Účet vytvorený. Lokálne (bez Resend) použite overovací odkaz nižšie.'
            : 'Účet vytvorený. Overte e-mail — odkaz sme poslali na vašu adresu.',
        )
        if (data.verify_path) setLocalVerify(data.verify_path)
        setMode('login')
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
          <Link href="/">← Invoice Copilot</Link>
        </p>
        <h1>{mode === 'login' ? 'Prihlásenie' : 'Vytvoriť účet'}</h1>
        <p className="muted">14 dní Solo trial. Heslo min. 8 znakov. E-mail treba overiť.</p>
        <form className="stack" onSubmit={onSubmit}>
          {mode === 'register' && (
            <>
              <label className="field">
                Meno
                <input value={name} onChange={(e) => setName(e.target.value)} />
              </label>
              <label className="field">
                Firma
                <input value={company} onChange={(e) => setCompany(e.target.value)} />
              </label>
            </>
          )}
          <label className="field">
            E-mail
            <input
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
          <label className="field">
            Heslo
            <input
              type="password"
              required
              minLength={8}
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          {error && <p className="err">{error}</p>}
          {info && <p className="ok">{info}</p>}
          {localVerify && (
            <p className="ok">
              <a href={localVerify}>Overiť e-mail (local)</a>
            </p>
          )}
          <button className="btn btn-primary" disabled={loading} type="submit">
            {loading ? '…' : mode === 'login' ? 'Prihlásiť' : 'Začať'}
          </button>
        </form>
        <p className="muted" style={{ marginTop: '1rem' }}>
          {mode === 'login' ? 'Nemáte účet?' : 'Už máte účet?'}{' '}
          <button
            type="button"
            className="btn btn-ghost"
            style={{ padding: 0 }}
            onClick={() => {
              setMode(mode === 'login' ? 'register' : 'login')
              setError('')
              setInfo('')
              setLocalVerify('')
            }}
          >
            {mode === 'login' ? 'Registrácia' : 'Prihlásenie'}
          </button>
        </p>
      </div>
    </div>
  )
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="auth-wrap">Načítavam…</div>}>
      <LoginForm />
    </Suspense>
  )
}
