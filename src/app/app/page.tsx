import Link from 'next/link'
import { getCurrentUser } from '@/lib/auth'
import { listInvoices, computeTotals } from '@/lib/invoice'
import '../app.css'

export default async function InvoicesPage() {
  const user = await getCurrentUser()
  if (!user) return null
  const invoices = await listInvoices(user.id)
  const hasSeller = Boolean(user.company_name?.trim() || user.name?.trim())
  const hasIban = Boolean(user.iban?.replace(/\s/g, '').length)

  return (
    <div>
      <div className="row" style={{ justifyContent: 'space-between', marginBottom: '1rem' }}>
        <div>
          <h1 className="app-h1">Faktúry</h1>
          <p className="muted">Free beta · draft → PDF / e-mail → zaplatené</p>
        </div>
        <Link className="btn btn-primary" href="/app/new">
          Nová faktúra
        </Link>
      </div>

      {invoices.length === 0 ? (
        <div className="panel stack" style={{ marginTop: 0 }}>
          <p style={{ margin: 0, fontSize: '1.05rem', letterSpacing: '-0.02em' }}>
            Vitajte — prvá faktúra za 3 kroky
          </p>
          <p className="muted">
            Free beta, bez karty. Najprv si nastavte dodávateľa, potom vytvorte draft z PDF alebo
            textu.
          </p>
          <ol className="onboard-steps">
            <li className={hasSeller && hasIban ? 'done' : undefined}>
              <div>
                <strong>Profil dodávateľa</strong>
                <p className="muted">
                  {hasSeller && hasIban
                    ? 'Firma a IBAN sú vyplnené — QR platba na PDF bude fungovať.'
                    : 'Doplňte firmu a IBAN, aby PDF malo dodávateľa a QR platbu.'}
                </p>
              </div>
              <Link className="btn btn-ghost btn-sm" href="/app/settings">
                {hasSeller && hasIban ? 'Upraviť' : 'Doplniť profil'}
              </Link>
            </li>
            <li>
              <div>
                <strong>Nová faktúra</strong>
                <p className="muted">Vložte PDF alebo text z e-mailu → skontrolujte draft.</p>
              </div>
              <Link className="btn btn-primary btn-sm" href="/app/new">
                Vytvoriť draft
              </Link>
            </li>
            <li>
              <div>
                <strong>PDF alebo e-mail</strong>
                <p className="muted">
                  Stiahnite PDF kedykoľvek. E-mail klientovi potrebuje jeho adresu (a Resend v
                  produkcii).
                </p>
              </div>
              <span className="muted" style={{ fontSize: '0.85rem' }}>
                Po uložení draftu
              </span>
            </li>
          </ol>
        </div>
      ) : (
        <div className="panel">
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
                      <span className={`badge ${inv.status}`}>{inv.status}</span>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
