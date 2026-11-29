import type { Metadata } from 'next'
import { GeistSans } from 'geist/font/sans'
import './globals.css'

export const metadata: Metadata = {
  title: 'Invoice Copilot',
  description: 'Z e-mailu alebo PDF na hotovú SK faktúru.',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="sk">
      <body className={GeistSans.className}>{children}</body>
    </html>
  )
}
