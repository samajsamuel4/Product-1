import { sql, newId } from './db'
import type { User } from './auth'
import { planLimit, isTrialActive } from './auth'

export type LineItem = {
  description: string
  qty: number
  unit_price: number
}

export type Invoice = {
  id: string
  user_id: string
  number: string
  status: 'draft' | 'sent' | 'paid' | 'overdue'
  client_name: string
  client_email: string
  client_ico: string
  client_address: string
  issue_date: string
  due_date: string
  currency: string
  vat_rate: number
  notes: string
  source_text: string
  line_items: LineItem[]
  sent_at: string | null
  paid_at: string | null
  created_at: string
  updated_at: string
}

export function computeTotals(items: LineItem[], vatRate: number) {
  const net = items.reduce((s, i) => s + i.qty * i.unit_price, 0)
  const vat = Math.round(net * (vatRate / 100) * 100) / 100
  const gross = Math.round((net + vat) * 100) / 100
  return {
    net: Math.round(net * 100) / 100,
    vat,
    gross,
  }
}

function parseItems(raw: unknown): LineItem[] {
  if (typeof raw === 'string') {
    try {
      return parseItems(JSON.parse(raw))
    } catch {
      return []
    }
  }
  if (!Array.isArray(raw)) return []
  return raw.map((i) => ({
    description: String((i as LineItem).description || ''),
    qty: Number((i as LineItem).qty) || 0,
    unit_price: Number((i as LineItem).unit_price) || 0,
  }))
}

function asIsoDate(value: unknown): string {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString().slice(0, 10)
  }
  const raw = String(value ?? '')
  if (/^\d{4}-\d{2}-\d{2}/.test(raw)) return raw.slice(0, 10)
  const parsed = new Date(raw)
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString().slice(0, 10)
  return new Date().toISOString().slice(0, 10)
}

function asIsoStamp(value: unknown): string | null {
  if (value == null || value === '') return null
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value.toISOString()
  const parsed = new Date(String(value))
  if (!Number.isNaN(parsed.getTime())) return parsed.toISOString()
  return String(value)
}

function mapRow(row: Record<string, unknown>): Invoice {
  return {
    id: String(row.id),
    user_id: String(row.user_id),
    number: String(row.number),
    status: row.status as Invoice['status'],
    client_name: String(row.client_name || ''),
    client_email: String(row.client_email || ''),
    client_ico: String(row.client_ico || ''),
    client_address: String(row.client_address || ''),
    issue_date: asIsoDate(row.issue_date),
    due_date: asIsoDate(row.due_date),
    currency: String(row.currency || 'EUR'),
    vat_rate: Number(row.vat_rate),
    notes: String(row.notes || ''),
    source_text: String(row.source_text || ''),
    line_items: parseItems(row.line_items),
    sent_at: asIsoStamp(row.sent_at),
    paid_at: asIsoStamp(row.paid_at),
    created_at: asIsoStamp(row.created_at) || '',
    updated_at: asIsoStamp(row.updated_at) || '',
  }
}

export async function nextInvoiceNumber(userId: string): Promise<string> {
  const year = new Date().getFullYear()
  const existing = await sql<{ year: number; last_seq: number }>(
    `select year, last_seq from invoice_counters where user_id = $1`,
    [userId],
  )
  let seq = 1
  if (!existing[0]) {
    await sql(`insert into invoice_counters (user_id, year, last_seq) values ($1, $2, 1)`, [
      userId,
      year,
    ])
  } else if (Number(existing[0].year) !== year) {
    await sql(`update invoice_counters set year = $2, last_seq = 1 where user_id = $1`, [
      userId,
      year,
    ])
  } else {
    seq = Number(existing[0].last_seq) + 1
    await sql(`update invoice_counters set last_seq = $2 where user_id = $1`, [userId, seq])
  }
  return `${year}${String(seq).padStart(4, '0')}`
}

export async function countInvoicesThisMonth(userId: string): Promise<number> {
  const rows = await sql<{ c: string }>(
    `select count(*)::text as c from invoices
     where user_id = $1
       and date_trunc('month', created_at) = date_trunc('month', now())`,
    [userId],
  )
  return Number(rows[0]?.c || 0)
}

export async function assertCanCreate(user: User): Promise<void> {
  if (!isTrialActive(user) && user.plan === 'trial') {
    throw new Error('trial_expired')
  }
  const used = await countInvoicesThisMonth(user.id)
  if (used >= planLimit(user.plan)) {
    throw new Error('plan_limit')
  }
}

export async function listInvoices(userId: string): Promise<Invoice[]> {
  // Mark overdue: sent + past due + not paid
  await sql(
    `update invoices set status = 'overdue', updated_at = now()
     where user_id = $1 and status = 'sent' and due_date < current_date`,
    [userId],
  )
  const rows = await sql(
    `select * from invoices where user_id = $1 order by created_at desc`,
    [userId],
  )
  return rows.map((r) => mapRow(r as Record<string, unknown>))
}

export async function getInvoice(userId: string, id: string): Promise<Invoice | null> {
  // Same overdue flip as list — PDF/detail must see current status.
  await sql(
    `update invoices set status = 'overdue', updated_at = now()
     where user_id = $1 and id = $2 and status = 'sent' and due_date < current_date`,
    [userId, id],
  )
  const rows = await sql(`select * from invoices where id = $1 and user_id = $2`, [id, userId])
  const row = rows[0]
  return row ? mapRow(row as Record<string, unknown>) : null
}

export type InvoiceInput = {
  client_name: string
  client_email: string
  client_ico?: string
  client_address?: string
  issue_date?: string
  due_date?: string
  vat_rate?: number
  notes?: string
  source_text?: string
  line_items: LineItem[]
  status?: Invoice['status']
}

export async function createInvoice(user: User, input: InvoiceInput): Promise<Invoice> {
  await assertCanCreate(user)
  const id = newId()
  const number = await nextInvoiceNumber(user.id)
  const vat = input.vat_rate === 0 ? 0 : 20
  const issue = input.issue_date || new Date().toISOString().slice(0, 10)
  const due =
    input.due_date ||
    (() => {
      const d = new Date(issue)
      d.setDate(d.getDate() + 14)
      return d.toISOString().slice(0, 10)
    })()
  await sql(
    `insert into invoices (
      id, user_id, number, status, client_name, client_email, client_ico, client_address,
      issue_date, due_date, vat_rate, notes, source_text, line_items
    ) values ($1,$2,$3,'draft',$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb)`,
    [
      id,
      user.id,
      number,
      input.client_name,
      input.client_email,
      input.client_ico || '',
      input.client_address || '',
      issue,
      due,
      vat,
      input.notes || '',
      input.source_text || '',
      JSON.stringify(input.line_items),
    ],
  )
  const inv = await getInvoice(user.id, id)
  if (!inv) throw new Error('create_failed')
  return inv
}

export async function updateInvoice(
  userId: string,
  id: string,
  input: Partial<InvoiceInput> & { status?: Invoice['status'] },
): Promise<Invoice | null> {
  const current = await getInvoice(userId, id)
  if (!current) return null
  if (current.status === 'paid') throw new Error('immutable')

  const next = {
    client_name: input.client_name ?? current.client_name,
    client_email: input.client_email ?? current.client_email,
    client_ico: input.client_ico ?? current.client_ico,
    client_address: input.client_address ?? current.client_address,
    issue_date: input.issue_date ?? current.issue_date,
    due_date: input.due_date ?? current.due_date,
    vat_rate: input.vat_rate === 0 || input.vat_rate === 20 ? input.vat_rate : current.vat_rate,
    notes: input.notes ?? current.notes,
    source_text: input.source_text ?? current.source_text,
    line_items: input.line_items ?? current.line_items,
    status: input.status ?? current.status,
  }

  await sql(
    `update invoices set
      client_name=$3, client_email=$4, client_ico=$5, client_address=$6,
      issue_date=$7, due_date=$8, vat_rate=$9, notes=$10, source_text=$11,
      line_items=$12::jsonb, status=$13, updated_at=now(),
      sent_at = case when $13 = 'sent' and sent_at is null then now() else sent_at end,
      paid_at = case when $13 = 'paid' then now() else paid_at end
     where id=$1 and user_id=$2`,
    [
      id,
      userId,
      next.client_name,
      next.client_email,
      next.client_ico,
      next.client_address,
      next.issue_date,
      next.due_date,
      next.vat_rate,
      next.notes,
      next.source_text,
      JSON.stringify(next.line_items),
      next.status,
    ],
  )
  return getInvoice(userId, id)
}
