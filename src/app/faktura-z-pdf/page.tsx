import type { Metadata } from 'next'
import SeoLanding from '@/components/SeoLanding'
import { SITE, seoFakturaZPdf } from '@/lib/seo-pages'

export const metadata: Metadata = {
  title: 'Faktúra z PDF',
  description:
    'Urob SK faktúru z PDF: nahraj súbor, uprav draft, stiahni PDF. Free beta pre freelancera — bez karty.',
  alternates: { canonical: `${SITE}/faktura-z-pdf` },
  openGraph: {
    title: 'Faktúra z PDF | Invoice Copilot',
    description: 'PDF → editovateľný draft slovenskej faktúry. Free beta.',
    url: `${SITE}/faktura-z-pdf`,
    siteName: 'Invoice Copilot',
    locale: 'sk_SK',
    type: 'website',
  },
}

export default function FakturaZPdfPage() {
  return <SeoLanding content={seoFakturaZPdf} />
}
