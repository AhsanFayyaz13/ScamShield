// The verification checklist. Ported from v1 app.js: three items always appear,
// and two more appear only when the message calls for them.

import type { Analysis } from '../rules/types';
import { OFFICIAL_LINKS } from './content';
import type { ChecklistItem, LinkRef } from './types';

// v1's wording cues for what kind of offer the message is.
const SCHOLARSHIP_CUES = /wazifa|وظیفہ|اسکالرشپ|داخلہ|scholar|fellow|fulbright|chevening|daad|erasmus|commonwealth|hec|admission|university/i;
const GOVERNMENT_JOB_CUES = /government|ministry|department|federal|provincial|test service|testing service|recruitment/i;
export const OVERSEAS_CUES = /bahar mulk|bairun|ویزا|بیرون ملک|سعودی|دبئی|overseas|abroad|gulf|saudi|dubai|uae|qatar|visa|foreign job|work permit/i;

export function buildChecklist(analysis: Analysis, text: string): ChecklistItem[] {
  const domains = [...new Set(analysis.links.map((link) => link.hostname))];
  const hasFeeFlag = analysis.flags.some((flag) => flag.id === 'fees' || flag.id === 'task-deposits');

  const officialLinks: LinkRef[] = [];
  if (SCHOLARSHIP_CUES.test(text)) officialLinks.push(OFFICIAL_LINKS.hecScholarships);
  if (GOVERNMENT_JOB_CUES.test(text)) officialLinks.push(OFFICIAL_LINKS.njp);

  const items: ChecklistItem[] = [
    {
      id: 'official',
      title: 'Confirm it on the official website',
      body: 'Type the organisation’s address yourself instead of tapping the link. Find the same notice there with the same title, deadline, eligibility and application route.',
      domains: [],
      links: officialLinks,
    },
    {
      id: 'domain',
      title: 'Check the domain’s age and registrar',
      body: `${domains.length ? 'Copy only the domain shown below' : 'Copy only the website domain'} into a registration-data lookup. Check the creation date and registrar. A brand-new domain claiming to be an established institution is a serious warning; hidden owner details alone are not proof.`,
      domains,
      links: [OFFICIAL_LINKS.icann, OFFICIAL_LINKS.pknic],
    },
    {
      id: 'contact',
      title: 'Find the official contact details',
      body: 'Get the phone number or email from the organisation’s official website or directory, not from the message. Ask them to confirm the offer and the sender. Compare the sender’s email domain with the official domain.',
      domains: [],
      links: [],
    },
  ];

  if (hasFeeFlag) {
    items.push({
      id: 'fee',
      title: 'Confirm any fee in writing',
      body: 'Check whether the official programme or employer page states the fee and payment method. Never pay to a personal bank account, mobile wallet or agent because a message says so.',
      domains: [],
      links: [],
    });
  }

  if (OVERSEAS_CUES.test(text)) {
    items.push({
      id: 'oep',
      title: 'Verify the overseas recruiter',
      body: 'Ask for the Overseas Employment Promoter licence number and check its status, expiry and office address with BE&OE.',
      domains: [],
      links: [OFFICIAL_LINKS.oepList],
    });
  }

  return items;
}
