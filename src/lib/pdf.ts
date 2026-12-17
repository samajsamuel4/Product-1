import PDFDocument from 'pdfkit'
import QRCode from 'qrcode'
import type { Invoice } from './invoice'
import { computeTotals } from './invoice'
import type { User } from './auth'
import { fmtSkDate, isPastDue } from './due'

function money(n: number, currency = 'EUR'): string {
  return `${n.toFixed(2).replace('.', ',')} ${currency}`
}

function fmtDate(iso: string): string {
  return fmtSkDate(iso)
}

/** Minimal EPC QR (SEPA Credit Transfer) — works with most EU banking apps. */
async function epcQrDataUrl(opts: {
  name: string
  iban: string
  amount: number
  currency: string
  reference: string
}): Promise<string | null> {
  const iban = opts.iban.replace(/\s/g, '').toUpperCase()
  if (!iban || iban.length < 15) return null
  const amount = `${opts.currency}${opts.amount.toFixed(2)}`
  const lines = [
    'BCD',
    '002',
    '1',
    'SCT',
    '',
    opts.name.slice(0, 70),
    iban,
    amount,
    '',
    '',
    opts.reference.slice(0, 140),
  ]
  try {
    return await QRCode.toDataURL(lines.join('\n'), {
      errorCorrectionLevel: 'M',
      margin: 1,
      width: 160,
    })
  } catch {
    return null
  }
}

export async function buildInvoicePdf(invoice: Invoice, seller: User): Promise<Buffer> {
  const totals = computeTotals(invoice.line_items, Number(invoice.vat_rate))
  const qr = await epcQrDataUrl({
    name: seller.company_name || seller.name || 'Invoice Copilot',
    iban: seller.iban,
    amount: totals.gross,
    currency: invoice.currency || 'EUR',
    reference: invoice.number,
  })

  const doc = new PDFDocument({ size: 'A4', margin: 50 })
  const chunks: Buffer[] = []
  doc.on('data', (c: Buffer) => chunks.push(c))

  const done = new Promise<Buffer>((resolve, reject) => {
    doc.on('end', () => resolve(Buffer.concat(chunks)))
    doc.on('error', reject)
  })

  const pastDue =
    invoice.status === 'overdue' ||
    isPastDue({ due_date: invoice.due_date, status: invoice.status })

  doc.fillColor('#1d1d1f')
  doc.fontSize(22).text('FAKTÚRA / INVOICE', { align: 'left' })
  doc.moveDown(0.3)
  doc.fontSize(11).fillColor('#6e6e73').text(`Číslo / Number: ${invoice.number}`)
  doc.text(`Dátum vystavenia / Issue: ${fmtDate(invoice.issue_date)}`)
  doc.text(`Splatnosť / Due: ${fmtDate(invoice.due_date)}`)
  if (pastDue) {
    doc.moveDown(0.35)
    doc.fontSize(12).fillColor('#b42318').text('PO SPLATNOSTI / OVERDUE', { align: 'left' })
    doc.fontSize(9).fillColor('#6e6e73').text('Prosím uhradte čo najskôr / Please pay as soon as possible.')
  }
  doc.moveDown()

  doc.fillColor('#1d1d1f').fontSize(12).text('Dodávateľ / Supplier', { underline: true })
  doc.fontSize(10).fillColor('#1d1d1f')
  doc.text(seller.company_name || seller.name || seller.email)
  if (seller.ico) doc.text(`IČO: ${seller.ico}`)
  if (seller.dic) doc.text(`DIČ: ${seller.dic}`)
  if (seller.iban) doc.text(`IBAN: ${seller.iban}`)
  doc.text(seller.email)
  doc.moveDown()

  doc.fontSize(12).text('Odberateľ / Client', { underline: true })
  doc.fontSize(10)
  doc.text(invoice.client_name || '—')
  if (invoice.client_ico) doc.text(`IČO: ${invoice.client_ico}`)
  if (invoice.client_address) doc.text(invoice.client_address)
  if (invoice.client_email) doc.text(invoice.client_email)
  doc.moveDown()

  const tableTop = doc.y
  doc.fontSize(10).fillColor('#6e6e73')
  doc.text('Popis', 50, tableTop, { width: 260 })
  doc.text('Množ.', 320, tableTop, { width: 50 })
  doc.text('Cena', 380, tableTop, { width: 70 })
  doc.text('Spolu', 460, tableTop, { width: 80, align: 'right' })
  doc
    .moveTo(50, tableTop + 14)
    .lineTo(545, tableTop + 14)
    .strokeColor('#e5e5ea')
    .stroke()

  let y = tableTop + 22
  doc.fillColor('#1d1d1f')
  for (const item of invoice.line_items) {
    const lineTotal = item.qty * item.unit_price
    doc.text(item.description || '—', 50, y, { width: 260 })
    doc.text(String(item.qty), 320, y, { width: 50 })
    doc.text(money(item.unit_price, invoice.currency), 380, y, { width: 70 })
    doc.text(money(lineTotal, invoice.currency), 460, y, { width: 80, align: 'right' })
    y += 20
  }

  doc.y = y + 10
  doc.fontSize(11)
  doc.text(`Základ / Net: ${money(totals.net, invoice.currency)}`, { align: 'right' })
  doc.text(`DPH / VAT ${invoice.vat_rate}%: ${money(totals.vat, invoice.currency)}`, {
    align: 'right',
  })
  doc.fontSize(13).text(`Celkom / Total: ${money(totals.gross, invoice.currency)}`, {
    align: 'right',
  })

  if (invoice.notes) {
    doc.moveDown()
    doc.fontSize(10).fillColor('#6e6e73').text('Poznámka / Notes')
    doc.fillColor('#1d1d1f').text(invoice.notes)
  }

  if (qr) {
    doc.moveDown()
    doc.fontSize(10).fillColor('#6e6e73').text('QR platba / Pay by QR (EPC)')
    const b64 = qr.replace(/^data:image\/png;base64,/, '')
    doc.image(Buffer.from(b64, 'base64'), { width: 110 })
  }

  doc.end()
  return done
}
