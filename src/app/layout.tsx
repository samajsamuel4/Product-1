import type { Metadata } from 'next'
import { GeistSans } from 'geist/font/sans'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL('https://invoice-copilot.apps.grok.bot'),
  title: {
    default: 'Invoice Copilot',
    template: '%s | Invoice Copilot',
  },
  description: 'Z e-mailu alebo PDF na hotovú SK faktúru. Free beta pre freelancera.',
  openGraph: {
    siteName: 'Invoice Copilot',
    locale: 'sk_SK',
    type: 'website',
  },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sk">
      <body className={GeistSans.className}>{children}</body>
    </html>
  )
}
