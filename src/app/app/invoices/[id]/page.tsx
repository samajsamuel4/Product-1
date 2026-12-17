'use client'

import { FormEvent, useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { invoiceSendErrorMessage } from '@/lib/send-errors'
import '../../../app.css'

type Invoice = {
  id: string
  number: string
  status: string
  client_name: string
  client_email: string
  client_ico: string
  client_address: string
  issue_date: string
  due_date: string
  vat_rate: number
  notes: string
  line_items: { description: string; qty: number; unit_price: number }[]
}

function looksLikeEmail(value: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim())
}

export default function InvoiceDetailPage() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [invoice, setInvoice] = useState<Invoice | null>(null)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [loading, setLoading] = useState(false)

  async function load() {
    const res = await fetch(`/api/invoices/${id}`)
    if (res.status === 401) {
      router.push('/login')
      return
    }
    const data = await res.json()
    if (res.ok) setInvoice(data.invoice)
  }

  useEffect(() => {
    void load()
  }, [id])

  const clientEmailOk = invoice ? looksLikeEmail(invoice.client_email || '') : false

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!invoice) return
    setLoading(true)
    setErr('')
    try {
      const res = await fetch(`/api/invoices/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invoice),
      })
      const data = await res.json()
      if (!res.ok) {
        setErr('Uloženie zlyhalo.')
        return
      }
      setInvoice(data.invoice)
      setMsg('Uložené.')
    } finally {
      setLoading(false)
    }
  }

  async function send() {
    setErr('')
    setMsg('')
    if (!invoice) return
    if (!looksLikeEmail(invoice.client_email || '')) {
      setErr(invoiceSendErrorMessage('missing_email'))
      return
    }
    setLoading(true)
    try {
      // Persist latest email before send so the API sees the form values.
      const saveRes = await fetch(`/api/invoices/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invoice),
      })
      if (!saveRes.ok) {
        setErr('Pred odoslaním sa nepodarilo uložiť zmeny. Skúste Uložiť zmeny.')
        return
      }
      const saved = await saveRes.json()
      if (saved.invoice) setInvoice(saved.invoice)

      const res = await fetch(`/api/invoices/${id}/send`, { method: 'POST' })
      const data = await res.json()
      if (!res.ok) {
        setErr(invoiceSendErrorMessage(data.error))
        return
      }
      setInvoice(data.invoice)
      setMsg(
        data.mocked
          ? 'Odoslané v sample móde (Resend nie je nastavený). PDF je pripravené — stiahnite ho alebo nastavte RESEND_API_KEY.'
          : 'E-mail s PDF odoslaný klientovi.',
      )
    } catch {
      setErr(invoiceSendErrorMessage(undefined))
    } finally {
      setLoading(false)
    }
  }

  async function markPaid() {
    setLoading(true)
    try {
      const res = await fetch(`/api/invoices/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'paid' }),
      })
      const data = await res.json()
      if (res.ok) setInvoice(data.invoice)
    } finally {
      setLoading(false)
    }
  }

  if (!invoice) return <p className="muted">Načítavam…</p>

  return (
    <div>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: '1rem' }}>
        <div>
          <h1 className="app-h1">Faktúra {invoice.number}</h1>
          <p className="muted">
            Stav: <span className={`badge ${invoice.status}`}>{invoice.status}</span>
          </p>
        </div>
        <div className="row">
          <a className="btn btn-ghost" href={`/api/invoices/${id}/pdf`}>
            Stiahnuť PDF
          </a>
          <button
            className="btn btn-primary"
            type="button"
            onClick={send}
            disabled={loading}
            title={
              clientEmailOk
                ? 'Odoslať PDF na e-mail klienta'
                : 'Najprv doplňte e-mail klienta'
            }
          >
            Poslať e-mail
          </button>
          {invoice.status !== 'paid' && (
            <button className="btn btn-ghost" type="button" onClick={markPaid} disabled={loading}>
              Označiť paid
            </button>
          )}
        </div>
      </div>

      {!clientEmailOk && (
        <p className="sample-banner" style={{ marginBottom: '1rem' }}>
          Na odoslanie e-mailu doplňte e-mail klienta nižšie. PDF môžete stiahnuť kedykoľvek.
        </p>
      )}

      <form className="panel" onSubmit={save}>
        {msg && <p className="ok">{msg}</p>}
        {err && <p className="err">{err}</p>}
        <div className="grid-2">
          <label className="field">
            Klient
            <input
              value={invoice.client_name}
              onChange={(e) => setInvoice({ ...invoice, client_name: e.target.value })}
            />
          </label>
          <label className="field">
            E-mail klienta
            <input
              type="email"
              value={invoice.client_email}
              onChange={(e) => setInvoice({ ...invoice, client_email: e.target.value })}
              placeholder="klient@firma.sk"
              aria-invalid={!clientEmailOk}
            />
          </label>
          <label className="field">
            IČO
            <input
              value={invoice.client_ico}
              onChange={(e) => setInvoice({ ...invoice, client_ico: e.target.value })}
            />
          </label>
          <label className="field">
            Splatnosť
            <input
              type="date"
              value={invoice.due_date?.slice(0, 10)}
              onChange={(e) => setInvoice({ ...invoice, due_date: e.target.value })}
            />
          </label>
          <label className="field">
            DPH
            <select
              value={invoice.vat_rate}
              onChange={(e) =>
                setInvoice({ ...invoice, vat_rate: Number(e.target.value) === 0 ? 0 : 20 })
              }
            >
              <option value={20}>20 %</option>
              <option value={0}>0 %</option>
            </select>
          </label>
          <label className="field">
            Adresa
            <input
              value={invoice.client_address}
              onChange={(e) => setInvoice({ ...invoice, client_address: e.target.value })}
            />
          </label>
        </div>

        <h3 style={{ marginTop: '1rem' }}>Položky</h3>
        {invoice.line_items.map((line, idx) => (
          <div className="line-row" key={idx} style={{ marginBottom: '0.5rem' }}>
            <label className="field">
              Popis
              <input
                value={line.description}
                onChange={(e) => {
                  const line_items = [...invoice.line_items]
                  line_items[idx] = { ...line, description: e.target.value }
                  setInvoice({ ...invoice, line_items })
                }}
              />
            </label>
            <label className="field">
              Množ.
              <input
                type="number"
                value={line.qty}
                onChange={(e) => {
                  const line_items = [...invoice.line_items]
                  line_items[idx] = { ...line, qty: Number(e.target.value) }
                  setInvoice({ ...invoice, line_items })
                }}
              />
            </label>
            <label className="field">
              Cena
              <input
                type="number"
                value={line.unit_price}
                onChange={(e) => {
                  const line_items = [...invoice.line_items]
                  line_items[idx] = { ...line, unit_price: Number(e.target.value) }
                  setInvoice({ ...invoice, line_items })
                }}
              />
            </label>
            <span />
          </div>
        ))}

        <label className="field" style={{ marginTop: '0.75rem' }}>
          Poznámka
          <textarea
            rows={2}
            value={invoice.notes}
            onChange={(e) => setInvoice({ ...invoice, notes: e.target.value })}
          />
        </label>

        <button className="btn btn-primary" style={{ marginTop: '1rem' }} disabled={loading}>
          Uložiť zmeny
        </button>
      </form>
    </div>
  )
}
