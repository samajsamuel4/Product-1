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
const LABELED_EMAIL_RE =
  /(?:e-?mail|mail)\s*[:.]?\s*([A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,})/i
const ICO_RE = /(?:IČO|ICO|IČ)\s*[:.]?\s*(\d{6,10})/i
const BUYER_HEAD_RE =
  /(?:^|\n)\s*(?:odberateľ|odberatel|klient|bill to|customer|buyer)(?=\s|:|$)\s*[:.]?\s*/i
const SELLER_HEAD_RE =
  /(?:^|\n)\s*(?:dodávateľ|dodavatel|supplier|seller)(?=\s|:|$)\s*[:.]?\s*/i
const AMOUNT_RE =
  /(?:suma|amount|total|celkom|spolu|price|cena)[^\d]{0,20}(\d+[.,]\d{2}|\d+)/i
const DUE_RE =
  /(?:splatnosť|splatnost|due|due date|termín)[^\d]{0,20}(\d{1,2}[./-]\d{1,2}[./-]\d{2,4})/i
const VAT_RE = /(?:DPH|VAT|tax)\s*[:.]?\s*(0|20|23)\s*%?/i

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

function sectionAfter(text: string, head: RegExp, stop: RegExp): string | null {
  const match = head.exec(text)
  if (!match || match.index == null) return null
  const rest = text.slice(match.index + match[0].length)
  const stopAt = rest.search(stop)
  return (stopAt >= 0 ? rest.slice(0, stopAt) : rest).trim()
}

function buyerScope(text: string): string {
  return sectionAfter(text, BUYER_HEAD_RE, SELLER_HEAD_RE) || text
}

function pickEmail(scope: string): string {
  return (scope.match(LABELED_EMAIL_RE)?.[1] || scope.match(EMAIL_RE)?.[0] || '').toLowerCase()
}

function pickIco(scope: string): string {
  return scope.match(ICO_RE)?.[1] || ''
}

function guessClientName(text: string): string {
  const buyer = sectionAfter(text, BUYER_HEAD_RE, SELLER_HEAD_RE)
  if (buyer) {
    const first = buyer
      .split(/\r?\n/)
      .map((l) => l.trim())
      .find((l) => l && !EMAIL_RE.test(l) && !ICO_RE.test(l) && !/^(za|dph|suma|celkom)\b/i.test(l))
    if (first) return first.replace(/^faktúra\s+pre\s+/i, '').slice(0, 120)
  }
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
  const labeled = text.match(
    /(?:^|[\n\s])(?:klient|odberateľ|odberatel|client|bill to|pre)(?=\s|:|$)[:.\s-]*(.+)/i,
  )
  if (labeled?.[1] && !EMAIL_RE.test(labeled[1])) {
    return labeled[1].replace(/^faktúra\s+/i, '').trim().slice(0, 120)
  }
  for (const line of lines.slice(0, 12)) {
    if (/s\.?\s*r\.?\s*o\.?/i.test(line) || /a\.?\s*s\.?/i.test(line) || /živnost/i.test(line)) {
      return line.replace(/^faktúra\s+pre\s+/i, '').slice(0, 120)
    }
  }
  const fallback = lines.find(
    (l) => !EMAIL_RE.test(l) && !ICO_RE.test(l) && !/^(suma|dph|za|celkom|spolu|splatnosť|splatnost)\b/i.test(l),
  )
  return fallback?.replace(/^faktúra\s+pre\s+/i, '').slice(0, 120) || ''
}

/** Heuristic field extraction from pasted email/PDF text. Always editable afterwards. */
export function extractFromText(raw: string): ExtractedInvoice {
  const text = raw.replace(/\u00a0/g, ' ').trim()
  const scope = buyerScope(text)
  const email = pickEmail(scope) || pickEmail(text)
  const ico = pickIco(scope) || pickIco(text)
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
  const vat_rate = vatRaw === '0' ? 0 : 20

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
