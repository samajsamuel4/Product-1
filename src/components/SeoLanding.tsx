import Link from 'next/link'
import '@/app/landing.css'

export type SeoPageContent = {
  brand: string
  h1: string
  lead: string
  problemTitle: string
  problemBody: string
  solutionTitle: string
  solutionBody: string
  bullets: string[]
  cta: string
  related: { href: string; label: string }[]
}

export default function SeoLanding({ content }: { content: SeoPageContent }) {
  return (
    <div className="page">
      <nav className="nav" aria-label="Main">
        <div className="nav-inner">
          <Link href="/" className="brand-mark">
            {content.brand}
          </Link>
          <div className="nav-actions">
            <Link className="btn btn-primary btn-sm nav-cta" href="/login">
              {content.cta}
            </Link>
          </div>
        </div>
      </nav>

      <main>
        <section className="hero" style={{ minHeight: 'auto', paddingBottom: '3rem' }}>
          <div className="hero-copy">
            <p className="hero-brand" style={{ fontSize: '1.1rem', marginBottom: '0.75rem' }}>
              {content.brand}
            </p>
            <h1 className="hero-headline">{content.h1}</h1>
            <p className="hero-sub">{content.lead}</p>
            <Link className="btn btn-primary" href="/login">
              {content.cta}
            </Link>
          </div>
        </section>

        <section className="block wrap" aria-labelledby="problem">
          <span className="section-eyebrow">Problém</span>
          <h2 className="section-title" id="problem">
            {content.problemTitle}
          </h2>
          <p className="section-body">{content.problemBody}</p>
        </section>

        <section className="block wrap" aria-labelledby="solution">
          <span className="section-eyebrow">Riešenie</span>
          <h2 className="section-title" id="solution">
            {content.solutionTitle}
          </h2>
          <p className="section-body">{content.solutionBody}</p>
          <ul className="problem-list">
            {content.bullets.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
          <p style={{ marginTop: '1.5rem' }}>
            <Link className="btn btn-primary" href="/login">
              {content.cta}
            </Link>
          </p>
        </section>

        <section className="block wrap" aria-labelledby="related">
          <h2 className="section-title" id="related" style={{ fontSize: '1.35rem' }}>
            Súvisiace
          </h2>
          <ul className="problem-list">
            {content.related.map((r) => (
              <li key={r.href}>
                <Link href={r.href}>{r.label}</Link>
              </li>
            ))}
            <li>
              <Link href="/">Invoice Copilot — úvod</Link>
            </li>
          </ul>
        </section>
      </main>

      <footer className="wrap footer">
        <p>
          <Link href="/">{content.brand}</Link> — free beta. PDF / e-mail → SK faktúra.
        </p>
      </footer>
    </div>
  )
}
