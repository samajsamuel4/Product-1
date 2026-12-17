/** Display labels for invoice status — keep CSS class keys in English. */

const LABELS: Record<string, string> = {
  draft: 'koncept',
  sent: 'odoslané',
  paid: 'zaplatené',
  overdue: 'po splatnosti',
}

export function statusLabel(status: string): string {
  return LABELS[status] || status
}
