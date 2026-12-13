import type { Metadata } from 'next'
import SeoLanding from '@/components/SeoLanding'
import { SITE, seoFakturaciaFreelancer } from '@/lib/seo-pages'

export const metadata: Metadata = {
  title: 'Fakturácia pre freelancera',
  description:
    'Jednoduchá fakturácia pre freelancera: z e-mailu alebo PDF na SK faktúru. Free beta — bez karty.',
  alternates: { canonical: `${SITE}/fakturacia-freelancer` },
  openGraph: {
    title: 'Fakturácia pre freelancera | Invoice Copilot',
    description: 'Rýchla SK faktúra pre živnostníkov. Free beta.',
    url: `${SITE}/fakturacia-freelancer`,
    siteName: 'Invoice Copilot',
    locale: 'sk_SK',
    type: 'website',
  },
}

export default function FakturaciaFreelancerPage() {
  return <SeoLanding content={seoFakturaciaFreelancer} />
}
