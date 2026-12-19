'use client'

import { VAT_RATES, vatOptionLabel, type VatRate } from '@/lib/vat'

export default function VatSelect({
  value,
  onChange,
  disabled,
}: {
  value: number
  onChange: (rate: VatRate) => void
  disabled?: boolean
}) {
  const current = VAT_RATES.includes(value as VatRate) ? (value as VatRate) : 23
  return (
    <select
      value={current}
      disabled={disabled}
      onChange={(e) => onChange(Number(e.target.value) as VatRate)}
    >
      {VAT_RATES.map((rate) => (
        <option key={rate} value={rate}>
          {vatOptionLabel(rate)}
        </option>
      ))}
    </select>
  )
}
