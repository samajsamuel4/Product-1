# Invoice Copilot

SK-first MVP: **PDF / text → editovateľný draft → PDF + e-mail klientovi**.

- Marketing: `/`
- App: `/app` (email + heslo)
- Plány: Solo 9 € · Studio 19 € (Stripe alebo sample upgrade)

## Run

```bash
npm install
env -u DATABASE_URL npm run dev
```

Open **http://127.0.0.1:3000**

Local DB uses in-memory PGlite (migrations applied on boot). Production gets Postgres via `cursor-app.json`.

## Secrets (Cursor → bind-app-secrets)

| Name | Purpose |
|------|---------|
| `RESEND_API_KEY` | Send invoice emails |
| `EMAIL_FROM` | From address |
| `STRIPE_SECRET_KEY` | Checkout |
| `STRIPE_WEBHOOK_SECRET` | Subscription webhooks |
| `STRIPE_PRICE_SOLO` | Stripe price id Solo |
| `STRIPE_PRICE_STUDIO` | Stripe price id Studio |

- **Email:** without `RESEND_API_KEY`, verification/invoice mail is mocked (logged). Local register returns a verify link when DB is PGlite.
- **Billing:** Stripe is **required** for upgrades — no free mock plan changes on a public deploy. Trial works without Stripe.
