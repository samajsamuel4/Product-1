import type { SeoPageContent } from '@/components/SeoLanding'

export const SITE = 'https://invoice-copilot.apps.grok.bot'

export const seoFakturaZPdf: SeoPageContent = {
  brand: 'Invoice Copilot',
  h1: 'Faktúra z PDF',
  lead: 'Nahraj PDF alebo vlož text — dostaneš editovateľný draft slovenskej faktúry. Free beta, bez karty.',
  problemTitle: 'PDF už máš. Faktúru stále píšeš ručne.',
  problemBody:
    'Suma, klient, DPH a splatnosť sú často v PDF alebo v prílohe e-mailu. Prepis do fakturačného nástroja žerie čas a robí chyby.',
  solutionTitle: 'Jeden flow: PDF → draft → PDF faktúra.',
  solutionBody:
    'Invoice Copilot vytiahne polia, ty ich skontroluješ a stiahneš hotovú SK faktúru. Žiadna ťažká účtovná platforma.',
  bullets: [
    'Upload PDF alebo vloženie textu',
    'SK číslovanie a DPH 0/20 %',
    'Editácia pred odoslaním',
    'Export PDF (QR platba, ak máš IBAN)',
  ],
  cta: 'Skúsiť zadarmo',
  related: [
    { href: '/fakturacia-freelancer', label: 'Fakturácia pre freelancera' },
    { href: '/sk/faktura-z-emailu', label: 'Faktúra z e-mailu' },
  ],
}

export const seoFakturaciaFreelancer: SeoPageContent = {
  brand: 'Invoice Copilot',
  h1: 'Fakturácia pre freelancera',
  lead: 'Rýchla SK faktúra z e-mailu alebo PDF. Pre živnostníkov a malé agentúry — teraz free beta.',
  problemTitle: 'Fakturácia ti žerie večery.',
  problemBody:
    'Freelanceri strácajú hodiny na prepise, DPH a splatnosti. Veľké nástroje sú buď drahé, alebo stále vyžadujú ručné zadávanie.',
  solutionTitle: 'Úzky tool. Jedna úloha.',
  solutionBody:
    'Vstup → draft faktúry → PDF. Invoice Copilot je postavený pre SK/CZ freelancera, nie ako plné účtovníctvo.',
  bullets: [
    'Bez karty počas free bety',
    'Draft vždy pred odoslaním',
    'Zoznam faktúr so stavmi',
    'Free beta teraz (draft + PDF + e-mail) · Solo/Studio neskôr',
  ],
  cta: 'Skúsiť zadarmo',
  related: [
    { href: '/faktura-z-pdf', label: 'Faktúra z PDF' },
    { href: '/sk/faktura-z-emailu', label: 'Faktúra z e-mailu' },
  ],
}

export const seoFakturaZEmailu: SeoPageContent = {
  brand: 'Invoice Copilot',
  h1: 'Faktúra z e-mailu',
  lead: 'Skopíruj text z e-mailu klienta — appka pripraví draft faktúry. Free beta pre SK freelancera.',
  problemTitle: 'Klient napísal „pošli faktúru“. Ty začínaš od nuly.',
  problemBody:
    'V e-maile už je meno, suma alebo popis práce. Prepisovať to do faktúry je zbytočná daň na pozornosť.',
  solutionTitle: 'Vlož text. Uprav draft. Hotovo.',
  solutionBody:
    'Invoice Copilot odhadne klienta, sumu a DPH. Ty skontroluješ a stiahneš PDF — alebo pošleš e-mail (keď je Resend nastavený).',
  bullets: [
    'Paste textu z e-mailu',
    'Heuristická extrakcia polí',
    'SK faktúra s DPH',
    'CTA: registrácia zadarmo',
  ],
  cta: 'Skúsiť zadarmo',
  related: [
    { href: '/faktura-z-pdf', label: 'Faktúra z PDF' },
    { href: '/fakturacia-freelancer', label: 'Fakturácia pre freelancera' },
  ],
}
