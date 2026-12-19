export type TotalsLine = {
  qty: number
  unit_price: number
}

export function computeTotals(items: TotalsLine[], vatRate: number) {
  const net = items.reduce((s, i) => s + Number(i.qty) * Number(i.unit_price), 0)
  const vat = Math.round(net * (vatRate / 100) * 100) / 100
  const gross = Math.round((net + vat) * 100) / 100
  return {
    net: Math.round(net * 100) / 100,
    vat,
    gross,
  }
}
