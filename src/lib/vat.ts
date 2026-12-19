/** Slovak VAT rates: 23% standard (from 2025), reduced 19%/5%, 0%, plus 20% for older drafts. */
export const VAT_RATES = [23, 20, 19, 5, 0] as const
export type VatRate = (typeof VAT_RATES)[number]

export const DEFAULT_VAT_RATE: VatRate = 23

export function isVatRate(value: unknown): value is VatRate {
  const n = Number(value)
  return VAT_RATES.includes(n as VatRate)
}

export function normalizeVatRate(value: unknown, fallback: number = DEFAULT_VAT_RATE): VatRate {
  const n = Number(value)
  if (isVatRate(n)) return n
  if (isVatRate(fallback)) return fallback
  return DEFAULT_VAT_RATE
}

export function vatOptionLabel(rate: VatRate): string {
  if (rate === 23) return '23 % (základná)'
  if (rate === 20) return '20 % (staršia sadzba)'
  if (rate === 19) return '19 % (znížená)'
  if (rate === 5) return '5 % (znížená)'
  return '0 %'
}
