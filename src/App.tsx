import { useState, type FormEvent } from 'react'
import { motion, useReducedMotion } from 'framer-motion'
import { copy, type Lang } from './i18n'
import './App.css'

const ease = [0.25, 0.1, 0.25, 1] as const

export default function App() {
  const [lang, setLang] = useState<Lang>('sk')
  const t = copy[lang]
  const reduceMotion = useReducedMotion()

  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'loading' | 'ok' | 'dup' | 'err' | 'invalid'>(
    'idle',
  )
  const [count, setCount] = useState<number | null>(null)

  const fade = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 16 },
        whileInView: { opacity: 1, y: 0 },
        viewport: { once: true, amount: 0.3 },
        transition: { duration: 0.8, ease },
      }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    const trimmed = email.trim()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setStatus('invalid')
      return
    }
    setStatus('loading')
    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed, lang }),
      })
      const data = (await res.json()) as {
        ok?: boolean
        duplicate?: boolean
        count?: number
      }
      if (!res.ok || !data.ok) {
        setStatus('err')
        return
      }
      if (typeof data.count === 'number') setCount(data.count)
      setStatus(data.duplicate ? 'dup' : 'ok')
      if (!data.duplicate) setEmail('')
    } catch {
      setStatus('err')
    }
  }

  async function downloadList() {
    try {
      const res = await fetch('/api/waitlist')
      const data = await res.json()
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = 'invoice-copilot-waitlist.json'
      a.click()
      URL.revokeObjectURL(url)
      if (typeof data.count === 'number') setCount(data.count)
    } catch {
      /* ignore */
    }
  }

  const statusMessage =
    status === 'ok'
      ? t.waitSuccess
      : status === 'dup'
        ? t.waitDuplicate
        : status === 'err'
          ? t.waitError
          : status === 'invalid'
            ? t.waitInvalid
            : ''

  return (
    <div className="page">
      <nav className="nav" aria-label="Main">
        <div className="nav-inner">
          <a href="#top" className="brand-mark">
            {t.brand}
          </a>
          <div className="nav-actions">
            <button
              type="button"
              className="lang-toggle"
              onClick={() => setLang((l) => (l === 'sk' ? 'en' : 'sk'))}
              aria-label={lang === 'sk' ? 'Switch to English' : 'Prepnúť na slovenčinu'}
            >
              {t.langLabel}
            </button>
            <a className="btn btn-primary btn-sm nav-cta" href="#waitlist">
              {t.navCta}
            </a>
          </div>
        </div>
      </nav>

      <main id="top">
        <section className="hero">
          <motion.div
            className="hero-copy"
            initial={reduceMotion ? false : { opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease }}
          >
            <h1 className="hero-brand">{t.brand}</h1>
            <p className="hero-headline">{t.headline}</p>
            <p className="hero-sub">{t.sub}</p>
            <a className="btn btn-primary" href="#waitlist">
              {t.cta}
            </a>
          </motion.div>

          <motion.div
            className="product-stage"
            aria-hidden
            initial={reduceMotion ? false : { opacity: 0, y: 28 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 1.05, delay: reduceMotion ? 0 : 0.15, ease }}
          >
            <div className="phone">
              <div className="phone-screen">
                <div className="phone-notch">
                  <span />
                </div>
                <div className="phone-app">
                  <div className="phone-top">
                    <strong>{t.phoneInvoice}</strong>
                    <span className="phone-badge">{t.phoneStatus}</span>
                  </div>
                  <div className="phone-field">
                    <label>{t.phoneClient}</label>
                    <p>Studio Nova s.r.o.</p>
                  </div>
                  <div className="phone-field phone-amount">
                    <label>{t.phoneAmount}</label>
                    <p>1 240,00 €</p>
                  </div>
                  <div className="phone-field">
                    <label>{t.phoneDue}</label>
                    <p>14. 12. 2026</p>
                  </div>
                  <div className="phone-send">{t.phoneSend}</div>
                </div>
              </div>
            </div>
          </motion.div>
        </section>

        <section className="block wrap" id="problem" aria-labelledby="problem-title">
          <motion.div {...fade}>
            <span className="section-eyebrow">{t.problemEyebrow}</span>
            <h2 className="section-title" id="problem-title">
              {t.problemTitle}
            </h2>
            <p className="section-body">{t.problemBody}</p>
            <ul className="problem-list">
              {t.problemPoints.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </motion.div>
        </section>

        <section className="block wrap" id="how" aria-labelledby="how-title">
          <motion.div {...fade}>
            <div className="center-head">
              <span className="section-eyebrow">{t.howEyebrow}</span>
              <h2 className="section-title" id="how-title">
                {t.howTitle}
              </h2>
              <p className="section-body">{t.howBody}</p>
            </div>
            <div className="steps">
              {t.steps.map((step, i) => (
                <motion.article
                  key={step.n}
                  className="step"
                  initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{
                    duration: 0.7,
                    delay: reduceMotion ? 0 : i * 0.08,
                    ease,
                  }}
                >
                  <div className="step-n">{step.n}</div>
                  <h3>{step.title}</h3>
                  <p>{step.body}</p>
                </motion.article>
              ))}
            </div>
          </motion.div>
        </section>

        <section className="block wrap" id="pricing" aria-labelledby="pricing-title">
          <motion.div {...fade}>
            <div className="center-head">
              <span className="section-eyebrow">{t.pricingEyebrow}</span>
              <h2 className="section-title" id="pricing-title">
                {t.pricingTitle}
              </h2>
              <p className="section-body">{t.pricingBody}</p>
            </div>
            <div className="plans">
              {t.plans.map((plan) => (
                <article
                  key={plan.id}
                  className={`plan${plan.featured ? ' featured' : ''}`}
                >
                  <h3 className="plan-name">{plan.name}</h3>
                  <div className="plan-price">
                    <strong>{plan.price}</strong>
                    <span>{plan.period}</span>
                  </div>
                  <p className="plan-detail">{plan.detail}</p>
                  <ul className="plan-features">
                    {plan.features.map((f) => (
                      <li key={f}>{f}</li>
                    ))}
                  </ul>
                </article>
              ))}
            </div>
            <p className="trial-note">{t.trialNote}</p>
          </motion.div>
        </section>

        <section
          className="block wrap waitlist"
          id="waitlist"
          aria-labelledby="wait-title"
        >
          <motion.div {...fade}>
            <div className="center-head">
              <span className="section-eyebrow">{t.waitEyebrow}</span>
              <h2 className="section-title" id="wait-title">
                {t.waitTitle}
              </h2>
              <p className="section-body">{t.waitBody}</p>
            </div>

            <div className="wait-panel">
              <form className="wait-form" onSubmit={onSubmit} noValidate>
                <label className="sr-only" htmlFor="email">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  name="email"
                  autoComplete="email"
                  placeholder={t.emailPlaceholder}
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value)
                    if (status !== 'idle' && status !== 'loading') setStatus('idle')
                  }}
                  required
                />
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={status === 'loading'}
                >
                  {status === 'loading' ? '…' : t.waitSubmit}
                </button>
              </form>
              <p
                className={`wait-msg${status === 'ok' || status === 'dup' ? ' ok' : status === 'err' || status === 'invalid' ? ' err' : ''}`}
                role="status"
                aria-live="polite"
              >
                {statusMessage}
                {count !== null && (status === 'ok' || status === 'dup')
                  ? ` (${count})`
                  : ''}
              </p>
              <div className="wait-meta">
                <button type="button" className="btn btn-ghost btn-sm" onClick={downloadList}>
                  {t.downloadList}
                </button>
              </div>
            </div>
          </motion.div>
        </section>
      </main>

      <footer className="wrap footer">
        <p>{t.footer}</p>
      </footer>
    </div>
  )
}
