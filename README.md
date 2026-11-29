# Invoice Copilot — landing

Apple-inspired marketing page (SK primary, EN toggle).

## Run

```bash
npm install
npm run dev
```

Preview: **http://127.0.0.1:5173**

## Design

- Light `#f5f5f7` canvas, near-black `#1d1d1f`, Apple blue `#0071e3`
- Typography: **Geist** (variable)
- Brand-first hero + iPhone product frame
- Restrained fade/slide motion

## Waitlist

Vite middleware → `POST /api/waitlist` only (email validated + rate-limited).
Signups are stored server-side in `data/waitlist.json` (gitignored; not served as static).
No public list download or GET dump.
