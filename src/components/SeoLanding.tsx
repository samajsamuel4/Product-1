import Link from 'next/link'
import '@/app/landing.css'

export type SeoFaq = { q: string; a: string }

export type SeoPageContent = {
  brand: string
  h1: string
  lead: string
  problemTitle: string
  problemBody: string
  solutionTitle: string
  solutionBody: string
  bullets: string[]
  faq: SeoFaq[]
  cta: string
  related: { href: string; label: string }[]
}

export default function SeoLanding({ content }: { content: SeoPageContent }) {
  const faqLd = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: content.faq.map((item) => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  }

  return (
    <div className="page">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqLd) }}
      />
      <nav className="nav" aria-label="Main">
        <div className="nav-inner">
          <Link href="/" className="brand-mark">
            {content.brand}
          </Link>
          <div className="nav-actions">
            <Link className="btn btn-ghost btn-sm" href="/">
              Úvod
            </Link>
            <Link className="btn btn-primary btn-sm nav-cta" href="/login">
              {content.cta}
            </Link>
          </div>
        </div>
      </nav>

      <main>
        <section className="hero" style={{ minHeight: 'auto', paddingBottom: '3rem' }}>
          <div className="hero-copy">
            <h1 className="hero-brand" style={{ marginBottom: '0.5rem' }}>
              {content.brand}
            </h1>
            <p className="hero-headline">{content.h1}</p>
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
        </section>

        <section className="block wrap" aria-labelledby="faq">
          <div className="center-head">
            <span className="section-eyebrow">FAQ</span>
            <h2 className="section-title" id="faq">
              Časté otázky
            </h2>
          </div>
          <dl className="seo-faq">
            {content.faq.map((item) => (
              <div key={item.q} className="seo-faq-item">
                <dt>{item.q}</dt>
                <dd>{item.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="block wrap seo-convert" aria-labelledby="convert">
          <h2 className="section-title" id="convert" style={{ fontSize: '1.6rem' }}>
            Free beta. Bez karty.
          </h2>
          <p className="section-body" style={{ marginInline: 'auto' }}>
            Registrácia → draft z PDF alebo e-mailu → PDF faktúra. Solo/Studio neskôr.
          </p>
          <p style={{ marginTop: '1.25rem' }}>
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
