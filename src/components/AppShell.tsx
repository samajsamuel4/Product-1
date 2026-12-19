'use client'

import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import '../app/app.css'

export default function AppShell({
  children,
  email,
  emailVerified = true,
}: {
  children: React.ReactNode
  email?: string
  emailVerified?: boolean
}) {
  const pathname = usePathname()
  const router = useRouter()

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' })
    router.push('/login')
    router.refresh()
  }

  const link = (href: string, label: string) => (
    <Link href={href} className={pathname === href || pathname.startsWith(href + '/') ? 'active' : ''}>
      {label}
    </Link>
  )

  return (
    <div className="app-shell">
      <header className="app-top">
        <Link href="/app" className="app-brand">
          Invoice Copilot
        </Link>
        <nav className="app-nav" aria-label="App">
          {link('/app', 'Faktúry')}
          {link('/app/new', 'Nová')}
          {link('/app/settings', 'Profil')}
          {link('/app/billing', 'Plán')}
          <span className="muted" style={{ fontSize: '0.85rem' }}>
            {email}
          </span>
          <button type="button" onClick={logout}>
            Odhlásiť
          </button>
        </nav>
      </header>
      <main className="app-main">
        {!emailVerified && (
          <p className="sample-banner">
            Free beta: účet je prihlásený, ale e-mail ešte nie je overený. Draft a PDF fungujú.
            Odoslanie faktúry klientovi vyžaduje overený e-mail (Resend).
          </p>
        )}
        {children}
      </main>
    </div>
  )
}
