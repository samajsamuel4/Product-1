/** Due-date helpers for UI + PDF (date-only, local calendar day). */

export function dueDateIso(value: string | null | undefined): string {
  return (value || '').slice(0, 10)
}

export function todayIso(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

/** Past due when unpaid and due_date is before today. */
export function isPastDue(opts: {
  due_date?: string | null
  status?: string | null
}): boolean {
  if (opts.status === 'paid') return false
  const due = dueDateIso(opts.due_date)
  if (!due) return false
  return due < todayIso()
}

export function fmtSkDate(iso: string): string {
  const [y, m, d] = dueDateIso(iso).split('-')
  if (!y || !m || !d) return iso
  return `${d}. ${m}. ${y}`
}
