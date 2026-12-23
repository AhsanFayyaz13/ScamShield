// Where to report, from docs/scamshield-v1.pdf section 8.

import { NCCIA_HELPLINE, OFFICIAL_LINKS } from './content';

export interface ReportingRoute {
  name: string;
  useFor: string;
  /** Null when there is no single website (the platform's own report button). */
  href: string | null;
  linkLabel: string;
}

export const REPORTING_ROUTES: readonly ReportingRoute[] = [
  { name: 'NCCIA (successor to FIA NR3C)', useFor: `Online fraud, fake portals, and cyber-enabled payment or identity fraud. 24/7 helpline ${NCCIA_HELPLINE}.`, href: OFFICIAL_LINKS.ncciaComplaint.href, linkLabel: 'NCCIA complaint form' },
  { name: 'BE&OE / Protectorate of Emigrants', useFor: 'Overseas recruitment, promoter complaints, and fake recruiting agents.', href: OFFICIAL_LINKS.beoeComplaints.href, linkLabel: 'BE&OE complaints' },
  { name: 'FIA Immigration & Anti-Human Smuggling', useFor: 'Forged visas or passports, immigration offences, smuggling and trafficking.', href: 'https://www.fia.gov.pk/contact', linkLabel: 'FIA contacts' },
  { name: 'Overseas Employment Corporation', useFor: 'Unofficial or extra payment requests in OEC programmes.', href: 'https://oec.gov.pk/fees-structure', linkLabel: 'OEC fee structure' },
  { name: 'The platform', useFor: 'The WhatsApp, Facebook, Instagram, LinkedIn, Telegram or email account or post.', href: null, linkLabel: 'Use the platform’s report button' },
];
