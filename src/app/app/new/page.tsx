'use client'

import { FormEvent, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  confidenceMessage,
  draftReviewHints,
  extractErrorMessage,
  type Confidence,
} from '@/lib/extract-ux'
import '../../app.css'

type Line = { description: string; qty: number; unit_price: number }

const sampleText = `Faktúra pre Studio Nova s.r.o.
IČO: 12345678
Email: uctovnictvo@studionova.sk
Za: UX audit Q4
Suma: 1240,00
DPH 20%
Splatnosť: 14.12.2026`

export default function NewInvoicePage() {
  const router = useRouter()
  const [source, setSource] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [clientName, setClientName] = useState('')
  const [clientEmail, setClientEmail] = useState('')
  const [clientIco, setClientIco] = useState('')
  const [clientAddress, setClientAddress] = useState('')
  const [dueDate, setDueDate] = useState('')
  const [vatRate, setVatRate] = useState<0 | 20>(20)
  const [notes, setNotes] = useState('')
  const [lines, setLines] = useState<Line[]>([{ description: '', qty: 1, unit_price: 0 }])
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const [hints, setHints] = useState<string[]>([])
  const [confidence, setConfidence] = useState<Confidence | null>(null)
  const [loading, setLoading] = useState(false)

  async function extract() {
    setErr('')
    setMsg('')
    setHints([])
    setConfidence(null)
    setLoading(true)
    try {
      let res: Response
      if (file) {
        const fd = new FormData()
        fd.set('file', file)
        if (source.trim()) fd.set('text', source)
        res = await fetch('/api/extract', { method: 'POST', body: fd })
      } else {
        res = await fetch('/api/extract', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text: source || sampleText }),
        })
      }
      const data = await res.json()
      if (!res.ok) {
        setErr(extractErrorMessage(data.error))
        return
      }
      const d = data.draft
      setClientName(d.client_name || '')
      setClientEmail(d.client_email || '')
      setClientIco(d.client_ico || '')
      setClientAddress(d.client_address || '')
      setDueDate(d.due_date || '')
      setVatRate(d.vat_rate === 0 ? 0 : 20)
      setNotes(d.notes || '')
      setLines(d.line_items?.length ? d.line_items : lines)
      if (data.source_text) setSource(data.source_text)
      const level = (d.confidence === 'high' || d.confidence === 'medium' ? d.confidence : 'low') as Confidence
      const copy = confidenceMessage(level)
      setConfidence(level)
      setHints(draftReviewHints(d))
      setMsg(`${copy.title}. ${copy.tip}`)
    } catch {
      setErr(extractErrorMessage(undefined))
    } finally {
      setLoading(false)
    }
  }

  async function onSave(e: FormEvent) {
    e.preventDefault()
    setLoading(true)
    setErr('')
    try {
      const res = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          client_name: clientName,
          client_email: clientEmail,
          client_ico: clientIco,
          client_address: clientAddress,
          due_date: dueDate || undefined,
          vat_rate: vatRate,
          notes,
          source_text: source,
          line_items: lines,
        }),
      })
      const data = await res.json()
      if (!res.ok) {
        setErr(
          data.error === 'plan_limit'
            ? 'Limit plánu. Upgradujte v Plán.'
            : data.error === 'trial_expired'
              ? 'Trial vypršal.'
              : 'Uloženie zlyhalo.',
        )
        return
      }
      router.push(`/app/invoices/${data.invoice.id}`)
    } catch {
      setErr('Uloženie zlyhalo.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div>
      <h1 className="app-h1">Nová faktúra</h1>
      <p className="muted" style={{ marginBottom: '1rem' }}>
        Vložte PDF alebo text → skontrolujte draft → uložte.
      </p>

      <div className="panel">
        <p className="sample-banner">
          Tip: prázdne pole textu použije sample Studio Nova. Po extrakcii vždy skontrolujte draft —
          istota je heuristická, nie účtovný audit.
        </p>
        <div className="grid-2">
          <label className="field" style={{ gridColumn: '1 / -1' }}>
            Text / e-mail
            <textarea
              rows={7}
              value={source}
              placeholder={sampleText}
              onChange={(e) => setSource(e.target.value)}
            />
          </label>
          <label className="field">
            PDF upload
            <input
              type="file"
              accept="application/pdf,.pdf,text/plain"
              onChange={(e) => setFile(e.target.files?.[0] || null)}
            />
          </label>
          <div className="row" style={{ alignItems: 'end' }}>
            <button type="button" className="btn btn-ghost" onClick={extract} disabled={loading}>
              Extrahovať draft
            </button>
            {!source.trim() && !file && (
              <span className="muted" style={{ fontSize: '0.85rem' }}>
                Bez vstupu → sample text
              </span>
            )}
          </div>
        </div>
      </div>

      <form className="panel" onSubmit={onSave}>
        {confidence && (
          <p className="muted" style={{ marginBottom: '0.5rem' }}>
            Istota:{' '}
            <span className={`badge ${confidence === 'high' ? 'paid' : confidence === 'medium' ? 'sent' : 'draft'}`}>
              {confidence === 'high' ? 'vysoká' : confidence === 'medium' ? 'stredná' : 'nízka'}
            </span>
          </p>
        )}
        {msg && <p className="ok">{msg}</p>}
        {hints.length > 0 && (
          <ul className="sample-banner" style={{ marginTop: '0.5rem', paddingLeft: '1.25rem' }}>
            {hints.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        )}
        {err && <p className="err">{err}</p>}
        <div className="grid-2">
          <label className="field">
            Klient
            <input required value={clientName} onChange={(e) => setClientName(e.target.value)} />
          </label>
          <label className="field">
            E-mail klienta
            <input
              type="email"
              required
              value={clientEmail}
              onChange={(e) => setClientEmail(e.target.value)}
            />
          </label>
          <label className="field">
            IČO
            <input value={clientIco} onChange={(e) => setClientIco(e.target.value)} />
          </label>
          <label className="field">
            Splatnosť
            <input type="date" value={dueDate} onChange={(e) => setDueDate(e.target.value)} />
          </label>
          <label className="field">
            DPH
            <select
              value={vatRate}
              onChange={(e) => setVatRate(Number(e.target.value) === 0 ? 0 : 20)}
            >
              <option value={20}>20 %</option>
              <option value={0}>0 %</option>
            </select>
          </label>
          <label className="field">
            Adresa
            <input value={clientAddress} onChange={(e) => setClientAddress(e.target.value)} />
          </label>
        </div>

        <h3 style={{ marginTop: '1.25rem' }}>Položky</h3>
        {lines.map((line, idx) => (
          <div className="line-row" key={idx} style={{ marginBottom: '0.5rem' }}>
            <label className="field">
              Popis
              <input
                required
                value={line.description}
                onChange={(e) => {
                  const next = [...lines]
                  next[idx] = { ...line, description: e.target.value }
                  setLines(next)
                }}
              />
            </label>
            <label className="field">
              Množ.
              <input
                type="number"
                min={0.01}
                step="0.01"
                required
                value={line.qty}
                onChange={(e) => {
                  const next = [...lines]
                  next[idx] = { ...line, qty: Number(e.target.value) }
                  setLines(next)
                }}
              />
            </label>
            <label className="field">
              Cena
              <input
                type="number"
                min={0}
                step="0.01"
                required
                value={line.unit_price}
                onChange={(e) => {
                  const next = [...lines]
                  next[idx] = { ...line, unit_price: Number(e.target.value) }
                  setLines(next)
                }}
              />
            </label>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setLines(lines.filter((_, i) => i !== idx))}
              disabled={lines.length === 1}
            >
              ×
            </button>
          </div>
        ))}
        <button
          type="button"
          className="btn btn-ghost"
          onClick={() => setLines([...lines, { description: '', qty: 1, unit_price: 0 }])}
        >
          + položka
        </button>

        <label className="field" style={{ marginTop: '1rem' }}>
          Poznámka
          <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} />
        </label>

        <div className="row" style={{ marginTop: '1rem' }}>
          <button className="btn btn-primary" type="submit" disabled={loading}>
            Uložiť draft
          </button>
        </div>
      </form>
    </div>
  )
}
