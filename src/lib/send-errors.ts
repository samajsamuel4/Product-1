/** Map invoice-send API error codes to actionable Slovak copy. */

export function invoiceSendErrorMessage(code: unknown): string {
  switch (code) {
    case 'email_unavailable':
      return 'E-mail nie je nastavený (chýba RESEND_API_KEY). PDF stále stiahnete tlačidlom nižšie.'
    case 'email_unverified':
      return 'Najprv overte svoj účetový e-mail, potom môžete posielať faktúry.'
    case 'missing_email':
      return 'Doplňte platný e-mail klienta a uložte zmeny pred odoslaním.'
    case 'invalid_recipient':
      return 'E-mail klienta nie je platný (nesmie byť .local alebo @example.com).'
    case 'rate_limited':
      return 'Príliš veľa odoslaní. Skúste znova o chvíľu (max 3/hodinu).'
    case 'not_found':
      return 'Faktúra sa nenašla.'
    case 'unauthorized':
      return 'Prihláste sa znova a skúste odoslať.'
    case 'send_failed':
      return 'Poskytovateľ e-mailu odmietol odoslanie. Skontrolujte RESEND_API_KEY a EMAIL_FROM.'
    default:
      if (typeof code === 'string' && code.trim()) {
        return `Odoslanie zlyhalo: ${code}`
      }
      return 'Odoslanie zlyhalo. Skúste znova alebo stiahnite PDF.'
  }
}
