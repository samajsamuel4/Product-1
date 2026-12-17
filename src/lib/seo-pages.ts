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
  faq: [
    {
      q: 'Aké PDF môžem nahrať?',
      a: 'Bežné textové PDF alebo sken s čitateľným textom. Po extrakcii vždy skontroluj draft pred odoslaním.',
    },
    {
      q: 'Je to zadarmo?',
      a: 'Áno — free beta bez karty. Draft, PDF a e-mail klientovi sú súčasťou bety. Solo/Studio zapneme neskôr.',
    },
    {
      q: 'Nahrádza to účtovníctvo?',
      a: 'Nie. Je to úzky tool na rýchlu SK faktúru z PDF/textu, nie plné účtovníctvo.',
    },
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
    'Draft → PDF → e-mail klientovi',
    'Zoznam faktúr so stavmi',
    'Solo/Studio neskôr — teraz bez limitu',
  ],
  faq: [
    {
      q: 'Pre koho je Invoice Copilot?',
      a: 'Pre živnostníkov, freelancera a malé agentúry, čo chcú rýchlu SK faktúru bez ťažkého ERP.',
    },
    {
      q: 'Musím platiť hneď?',
      a: 'Nie. Free beta je bez karty. Platené Solo (9 €) a Studio (19 €) zapneme až neskôr.',
    },
    {
      q: 'Funguje QR platba?',
      a: 'Áno, EPC QR na PDF — keď v profile doplníš IBAN dodávateľa.',
    },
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
    'SK faktúra s DPH a QR',
    'Registrácia zadarmo, bez karty',
  ],
  faq: [
    {
      q: 'Ako z e-mailu urobím faktúru?',
      a: 'Skopíruj relevantný text, vlož ho do appky, skontroluj draft a stiahni PDF alebo pošli klientovi.',
    },
    {
      q: 'Funguje to aj bez napojenia na Gmail?',
      a: 'Áno. Stačí vložiť text — nemusíš pripájať mailbox.',
    },
    {
      q: 'Je e-mail klientovi súčasťou bety?',
      a: 'Áno, počas free bety. V produkcii potrebuješ nastavený Resend; PDF môžeš stiahnuť vždy.',
    },
  ],
  cta: 'Skúsiť zadarmo',
  related: [
    { href: '/faktura-z-pdf', label: 'Faktúra z PDF' },
    { href: '/fakturacia-freelancer', label: 'Fakturácia pre freelancera' },
  ],
}
