import Link from 'next/link'
import { getCurrentUser } from '@/lib/auth'
import { listInvoices, computeTotals } from '@/lib/invoice'
import { statusLabel } from '@/lib/status-label'
import '../app.css'

export default async function InvoicesPage() {
  const user = await getCurrentUser()
  if (!user) return null
  const invoices = await listInvoices(user.id)

  return (
    <div>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: '1rem' }}>
        <div>
          <h1 className="app-h1">Faktúry</h1>
          <p className="muted">
            Free beta · draft → odoslané → zaplatené / po splatnosti
          </p>
        </div>
        <Link className="btn btn-primary" href="/app/new">
          Nová faktúra
        </Link>
      </div>

      <div className="panel">
        {invoices.length === 0 ? (
          <p className="muted">Zatiaľ žiadne faktúry. Vložte PDF/text a vytvorte draft.</p>
        ) : (
          <table className="table">
            <thead>
              <tr>
                <th>Číslo</th>
                <th>Klient</th>
                <th>Splatnosť</th>
                <th>Suma</th>
                <th>Stav</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => {
                const t = computeTotals(inv.line_items, Number(inv.vat_rate))
                return (
                  <tr key={inv.id}>
                    <td>
                      <Link href={`/app/invoices/${inv.id}`}>{inv.number}</Link>
                    </td>
                    <td>{inv.client_name}</td>
                    <td>{inv.due_date}</td>
                    <td>
                      {t.gross.toFixed(2)} {inv.currency}
                    </td>
                    <td>
                      <span className={`badge ${inv.status}`}>{statusLabel(inv.status)}</span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}
