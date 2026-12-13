import type { Metadata } from 'next'
import SeoLanding from '@/components/SeoLanding'
import { SITE, seoFakturaZEmailu } from '@/lib/seo-pages'

export const metadata: Metadata = {
  title: 'Faktúra z e-mailu',
  description:
    'Vlož text z e-mailu a získaj draft SK faktúry. Free beta pre freelancera — bez karty.',
  alternates: { canonical: `${SITE}/sk/faktura-z-emailu` },
  openGraph: {
    title: 'Faktúra z e-mailu | Invoice Copilot',
    description: 'E-mail → draft faktúry. Free beta.',
    url: `${SITE}/sk/faktura-z-emailu`,
    siteName: 'Invoice Copilot',
    locale: 'sk_SK',
    type: 'website',
  },
}

export default function FakturaZEmailuPage() {
  return <SeoLanding content={seoFakturaZEmailu} />
}
