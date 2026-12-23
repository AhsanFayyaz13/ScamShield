// Wording and official links used in the report. Taken from v1 (research snapshot
// 7 November 2026) and docs/scamshield-v1.pdf section 8. Links must be rechecked
// before publishing; a weekly link check is planned for phase 4.
// Wording rule: never say "safe" or "confirmed scam". The score shows risk
// indicators, not proof.

import type { Band } from '../rules/types';

export const LINKS_LAST_CHECKED = '2026-11-07';

export const DISCLAIMER = 'This tool shows risk indicators, not proof. Always verify through official channels.';

export const LIMITED_CONTEXT_WARNING =
  'Limited context: this is very short or only a link. ScamShield cannot judge an offer it cannot read, so the score may understate the risk. Paste the full message if you have it.';

export const WEBSITE_CHECK_NOTE =
  'ScamShield read these as text and did not open them. An exact match means only that the hostname is in the official directory; check the message, fee and person separately.';

export const WEBSITE_STATUS = {
  lookalike: 'Lookalike or unsafe pattern',
  unknown: 'Not in the official directory',
} as const;

export const EXAMPLE_LABELS = {
  scam: 'Demo: scam example',
  'legitimate-looking': 'Demo: legitimate-looking example',
} as const;

export const NO_FLAGS = {
  title: 'No listed red flags matched.',
  body: 'The rules only detect fixed warning patterns. A scam can still use different wording, so complete the checklist below.',
};

export const BAND_COPY: Record<Band, { title: string; summary: string }> = {
  Low: {
    title: 'Low risk indicators',
    summary:
      'Few or none of ScamShield’s listed red flags matched. That is not a guarantee: confirm the source before sharing documents or applying.',
  },
  Medium: {
    title: 'Medium risk indicators',
    summary:
      'Some warning signs matched. Pause and verify through the organisation’s official website before replying, paying, or sharing personal details.',
  },
  High: {
    title: 'High risk indicators',
    summary:
      'Several strong scam indicators matched. Do not pay, send documents, or share codes until you have independently verified the offer.',
  },
};

export const OFFICIAL_LINKS = {
  icann: { label: 'ICANN Lookup', href: 'https://lookup.icann.org/' },
  pknic: { label: 'PKNIC for .pk domains', href: 'https://www.pknic.net.pk/' },
  hecScholarships: { label: 'HEC scholarships', href: 'https://www.hec.gov.pk/site/scholarships' },
  njp: { label: 'National Jobs Portal', href: 'https://njp.gov.pk/' },
  oepList: { label: 'BE&OE licensed promoters', href: 'https://beoe.gov.pk/list-of-oeps?show=active' },
  beoeComplaints: { label: 'BE&OE complaints', href: 'https://beoe.gov.pk/feedback-complaints' },
  ncciaComplaint: { label: 'NCCIA complaint form', href: 'https://complaint.nccia.gov.pk/' },
  citizenPortal: { label: 'Pakistan Citizen Portal', href: 'https://web.citizenportal.gov.pk' },
} as const;

export const NCCIA_HELPLINE = '1799';
export const NCCIA_EMAIL = 'helpdesk@nccia.gov.pk';

export interface PlatformGuide {
  id: string;
  name: string;
  /** Wording in the message that suggests it came through this platform. */
  pattern: RegExp;
  href: string;
  how: string;
}

export const PLATFORMS: readonly PlatformGuide[] = [
  { id: 'whatsapp', name: 'WhatsApp', pattern: /whats\s?app|واٹس\s?ایپ/i, href: 'https://faq.whatsapp.com/2286952358121083', how: 'Open the chat, tap the contact name, then Report and Block.' },
  { id: 'facebook', name: 'Facebook', pattern: /facebook|\bfb\b|messenger/i, href: 'https://www.facebook.com/help/174210519303259', how: 'Use the post or profile menu and choose Report.' },
  { id: 'instagram', name: 'Instagram', pattern: /instagram|\binsta\b/i, href: 'https://help.instagram.com/165828726894770/', how: 'Report the post, message or account in the app.' },
  { id: 'linkedin', name: 'LinkedIn', pattern: /linkedin/i, href: 'https://www.linkedin.com/help/linkedin/answer/a513290', how: 'Open the job post, choose More, then Report this job.' },
  { id: 'telegram', name: 'Telegram', pattern: /telegram/i, href: 'https://telegram.org/faq_spam', how: 'Use Report spam in the chat or channel.' },
  { id: 'email', name: 'Email / Gmail', pattern: /gmail|e-?mail|@/i, href: 'https://support.google.com/mail/answer/8253?hl=en', how: 'In Gmail, open the message, choose More, then Report phishing.' },
];
