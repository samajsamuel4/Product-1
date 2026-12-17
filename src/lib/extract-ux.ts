/** Slovak copy for extract confidence + API errors on /app/new. */

export type Confidence = 'low' | 'medium' | 'high'

export function extractErrorMessage(code: unknown): string {
  switch (code) {
    case 'empty':
      return 'Vložte text alebo nahrajte PDF pred extrakciou.'
    case 'too_large':
      return 'Súbor alebo text je príliš veľký (max ~5 MB / 50k znakov).'
    case 'pdf_parse_failed':
      return 'PDF sa nepodarilo prečítať. Skúste iné PDF alebo vložte text ručne.'
    case 'rate_limited':
      return 'Príliš veľa extrakcií. Skúste o chvíľu.'
    case 'unauthorized':
      return 'Prihláste sa znova.'
    default:
      return 'Extrakcia zlyhala. Skúste znova alebo vyplňte draft ručne.'
  }
}

export function confidenceMessage(level: Confidence): { title: string; tip: string } {
  if (level === 'high') {
    return {
      title: 'Vysoká istota draftu',
      tip: 'Heuristika našla väčšinu polí. Aj tak skontrolujte sumu, DPH a e-mail pred uložením.',
    }
  }
  if (level === 'medium') {
    return {
      title: 'Stredná istota draftu',
      tip: 'Niektoré polia môžu chýbať alebo byť odhadnuté. Doplňte IČO, e-mail alebo splatnosť, ak treba.',
    }
  }
  return {
    title: 'Nízka istota draftu',
    tip: 'Málo signálov v texte. Skontrolujte klienta, sumu a položky — alebo vložte bohatší text / sample.',
  }
}

export function draftReviewHints(draft: {
  client_name?: string
  client_email?: string
  client_ico?: string
  due_date?: string
  line_items?: { description?: string; unit_price?: number }[]
}): string[] {
  const hints: string[] = []
  if (!draft.client_name?.trim()) hints.push('Chýba meno klienta')
  if (!draft.client_email?.trim()) hints.push('Chýba e-mail klienta (potrebný na odoslanie)')
  if (!draft.client_ico?.trim()) hints.push('IČO nebolo nájdené — doplňte ak ho máte')
  if (!draft.due_date?.trim()) hints.push('Chýba splatnosť')
  const first = draft.line_items?.[0]
  if (!first?.description?.trim()) hints.push('Chýba popis položky')
  if (!(first && Number(first.unit_price) > 0)) hints.push('Suma položky je 0 — skontrolujte cenu')
  return hints
}
