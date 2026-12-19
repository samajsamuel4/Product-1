import { DEFAULT_VAT_RATE, isVatRate } from './vat'

export type ExtractedLine = {
  description: string
  qty: number
  unit_price: number
}

export type ExtractedInvoice = {
  client_name: string
  client_email: string
  client_ico: string
  client_address: string
  due_date: string
  vat_rate: number
  notes: string
  line_items: ExtractedLine[]
  confidence: 'low' | 'medium' | 'high'
}

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i
const ICO_RE = /(?:IČO|ICO|IČ)\s*[:.]?\s*(\d{6,10})/i
const AMOUNT_RE =
  /(?:suma|amount|total|celkom|spolu|price|cena)[^\d]{0,20}(\d+[.,]\d{2}|\d+)/i
const DUE_RE =
  /(?:splatnosť|splatnost|due|due date|termín)[^\d]{0,20}(\d{1,2}[./-]\d{1,2}[./-]\d{2,4})/i
const VAT_RE = /(?:DPH|VAT|tax)\s*[:.]?\s*(0|5|19|20|23)\s*%?/i

function parseAmount(raw: string): number {
  const n = Number(raw.replace(',', '.').replace(/\s/g, ''))
  return Number.isFinite(n) ? Math.round(n * 100) / 100 : 0
}

function parseSkDate(raw: string): string {
  const m = raw.match(/(\d{1,2})[./-](\d{1,2})[./-](\d{2,4})/)
  if (!m) {
    const d = new Date()
    d.setDate(d.getDate() + 14)
    return d.toISOString().slice(0, 10)
  }
  const day = m[1]!.padStart(2, '0')
  const month = m[2]!.padStart(2, '0')
  let year = m[3]!
  if (year.length === 2) year = `20${year}`
  return `${year}-${month}-${day}`
}

function guessClientName(text: string): string {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
  const labeled = text.match(
    /(?:klient|odberateľ|odberatel|client|bill to|pre)\s*[:.-]?\s*(.+)/i,
  )
  if (labeled?.[1]) {
    return labeled[1].replace(/^faktúra\s+/i, '').trim().slice(0, 120)
  }
  for (const line of lines.slice(0, 12)) {
    if (/s\.?\s*r\.?\s*o\.?/i.test(line) || /a\.?\s*s\.?/i.test(line) || /živnost/i.test(line)) {
      return line.replace(/^faktúra\s+pre\s+/i, '').slice(0, 120)
    }
  }
  return lines[0]?.replace(/^faktúra\s+pre\s+/i, '').slice(0, 120) || ''
}

/** Heuristic field extraction from pasted email/PDF text. Always editable afterwards. */
export function extractFromText(raw: string): ExtractedInvoice {
  const text = raw.replace(/\u00a0/g, ' ').trim()
  const email = text.match(EMAIL_RE)?.[0] || ''
  const ico = text.match(ICO_RE)?.[1] || ''
  const amountMatch = text.match(AMOUNT_RE)
  const amount = amountMatch ? parseAmount(amountMatch[1]!) : 0
  const dueRaw = text.match(DUE_RE)?.[1]
  const due_date = dueRaw
    ? parseSkDate(dueRaw)
    : (() => {
        const d = new Date()
        d.setDate(d.getDate() + 14)
        return d.toISOString().slice(0, 10)
      })()
  const vatRaw = text.match(VAT_RE)?.[1]
  const vatNum = vatRaw != null ? Number(vatRaw) : NaN
  const vat_rate = isVatRate(vatNum) ? vatNum : DEFAULT_VAT_RATE

  const descMatch = text.match(/(?:za|for|popis|description|služba|service)\s*[:.-]?\s*(.+)/i)
  const description = (descMatch?.[1] || 'Služby / Services').trim().slice(0, 200)

  const hits = [email, ico, amount > 0, dueRaw].filter(Boolean).length
  const confidence: ExtractedInvoice['confidence'] =
    hits >= 3 ? 'high' : hits >= 1 ? 'medium' : 'low'

  return {
    client_name: guessClientName(text),
    client_email: email.toLowerCase(),
    client_ico: ico,
    client_address: '',
    due_date,
    vat_rate,
    notes: '',
    line_items: [
      {
        description,
        qty: 1,
        unit_price: amount || 0,
      },
    ],
    confidence,
  }
}
