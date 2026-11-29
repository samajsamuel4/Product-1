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

`vercel.json` sets `framework: nextjs` and `outputDirectory: .next` (not Vite `dist`).

## Secrets (Cursor → bind-app-secrets)

| Name | Purpose |
|------|---------|
| `APP_URL` | Canonical public origin (e.g. `https://invoice-copilot.apps.grok.bot`) for verify links |
| `RESEND_API_KEY` | Send invoice / verification emails |
| `EMAIL_FROM` | From address |
| `STRIPE_SECRET_KEY` | Checkout |
| `STRIPE_WEBHOOK_SECRET` | Subscription webhooks |
| `STRIPE_PRICE_SOLO` | Stripe price id Solo |
| `STRIPE_PRICE_STUDIO` | Stripe price id Studio |

- **Email:** hosted/production requires `RESEND_API_KEY` + `APP_URL` (no Host-header links). Local PGlite may mock mail.
- **Billing:** Stripe is **required** for upgrades — no free mock plan changes on a public deploy. Trial works without Stripe.
