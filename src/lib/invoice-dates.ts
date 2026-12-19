const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/

export function isIsoDate(value: string): boolean {
  if (!ISO_DATE.test(value)) return false
  const [year, month, day] = value.split('-').map(Number)
  const utc = new Date(Date.UTC(year, month - 1, day))
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  )
}

export function assertInvoiceDates(issue: string, due: string): void {
  if (!isIsoDate(issue) || !isIsoDate(due)) {
    throw new Error('invalid_dates')
  }
  if (due < issue) {
    throw new Error('due_before_issue')
  }
}

export function defaultDueDate(issue: string): string {
  const utc = new Date(`${issue}T00:00:00Z`)
  utc.setUTCDate(utc.getUTCDate() + 14)
  return utc.toISOString().slice(0, 10)
}
