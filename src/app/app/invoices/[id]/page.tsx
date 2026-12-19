'use client'

import { FormEvent, useEffect, useState } from 'react'
import { useParams, useRouter } from 'next/navigation'
import { computeTotals } from '@/lib/totals'
import '../../../app.css'

type Line = { description: string; qty: number; unit_price: number }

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
  currency: string
  vat_rate: number
  notes: string
  line_items: Line[]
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

  function setLines(line_items: Line[]) {
    if (!invoice) return
    setInvoice({ ...invoice, line_items })
  }

  async function save(e: FormEvent) {
    e.preventDefault()
    if (!invoice) return
    const cleaned = invoice.line_items
      .map((line) => ({
        description: line.description.trim(),
        qty: Number(line.qty),
        unit_price: Number(line.unit_price),
      }))
      .filter((line) => line.description)
    if (cleaned.length === 0) {
      setErr('Pridajte aspoň jednu položku s popisom.')
      return
    }
    if (cleaned.some((line) => !(line.qty > 0) || line.unit_price < 0 || Number.isNaN(line.qty))) {
      setErr('Množstvo musí byť väčšie ako 0 a cena nesmie byť záporná.')
      return
    }
    setLoading(true)
    setErr('')
    try {
      const res = await fetch(`/api/invoices/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_name: invoice.client_name,
          client_email: invoice.client_email,
          client_ico: invoice.client_ico,
          client_address: invoice.client_address,
          due_date: invoice.due_date,
          vat_rate: invoice.vat_rate,
          notes: invoice.notes,
          line_items: cleaned,
        }),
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
    setLoading(true)
    setErr('')
    setMsg('')
    try {
      const res = await fetch(`/api/invoices/${id}/send`, { method: 'POST' })
      const data = await res.json()
      if (!res.ok) {
        setErr('Odoslanie zlyhalo.')
        return
      }
      setInvoice(data.invoice)
      setMsg(
        data.mocked
          ? 'Odoslané v sample móde (Resend nie je nastavený). PDF je pripravené.'
          : 'E-mail s PDF odoslaný klientovi.',
      )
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
          <button className="btn btn-primary" type="button" onClick={send} disabled={loading}>
            Poslať e-mail
          </button>
          {invoice.status !== 'paid' && (
            <button className="btn btn-ghost" type="button" onClick={markPaid} disabled={loading}>
              Označiť paid
            </button>
          )}
        </div>
      </div>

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
            E-mail
            <input
              type="email"
              value={invoice.client_email}
              onChange={(e) => setInvoice({ ...invoice, client_email: e.target.value })}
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
                  setLines(line_items)
                }}
              />
            </label>
            <label className="field">
              Množ.
              <input
                type="number"
                min={0.01}
                step="0.01"
                value={line.qty}
                onChange={(e) => {
                  const line_items = [...invoice.line_items]
                  line_items[idx] = { ...line, qty: Number(e.target.value) }
                  setLines(line_items)
                }}
              />
            </label>
            <label className="field">
              Cena
              <input
                type="number"
                min={0}
                step="0.01"
                value={line.unit_price}
                onChange={(e) => {
                  const line_items = [...invoice.line_items]
                  line_items[idx] = { ...line, unit_price: Number(e.target.value) }
                  setLines(line_items)
                }}
              />
            </label>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setLines(invoice.line_items.filter((_, i) => i !== idx))}
              disabled={invoice.line_items.length === 1}
            >
              ×
            </button>
          </div>
        ))}
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() =>
            setLines([...invoice.line_items, { description: '', qty: 1, unit_price: 0 }])
          }
        >
          + položka
        </button>

        {(() => {
          const totals = computeTotals(invoice.line_items, Number(invoice.vat_rate))
          const currency = invoice.currency || 'EUR'
          return (
            <p className="muted" style={{ marginTop: '0.85rem' }}>
              Základ {totals.net.toFixed(2)} {currency} · DPH {totals.vat.toFixed(2)} {currency} ·{' '}
              <strong>
                Celkom {totals.gross.toFixed(2)} {currency}
              </strong>
            </p>
          )
        })()}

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
