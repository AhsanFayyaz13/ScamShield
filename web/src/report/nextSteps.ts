// "What to do next". Ported from v1 app.js: the first step changes with the band,
// the platform step names the platform the message came through when it can tell,
// and the BE&OE step appears for overseas recruitment.

import type { Analysis, Band } from '../rules/types';
import { NCCIA_EMAIL, NCCIA_HELPLINE, OFFICIAL_LINKS, PLATFORMS } from './content';
import { OVERSEAS_CUES } from './checklist';
import type { NextStep } from './types';

const FIRST_STEP: Record<Band, { title: string; body: string }> = {
  High: {
    title: 'Do not engage further',
    body: 'Stop here. Do not pay, send CNIC or passport scans, share bank details, or reveal any OTP, PIN or password. Do not tap more links.',
  },
  Medium: {
    title: 'Verify before you respond',
    body: 'Pause before replying. Complete the checklist and share nothing until the organisation confirms the offer.',
  },
  Low: {
    title: 'Verify anyway',
    body: 'Still verify the source before applying, especially before sharing documents or making any payment.',
  },
};

/** How many platforms to list when the message gives no clue which one it came from. */
const DEFAULT_PLATFORM_COUNT = 4;

export function buildNextSteps(analysis: Analysis, text: string): NextStep[] {
  const detected = PLATFORMS.filter((platform) => platform.pattern.test(text));
  const platformList = detected.length ? detected : PLATFORMS.slice(0, DEFAULT_PLATFORM_COUNT);
  const onePlatform = detected.length === 1 ? detected[0] : undefined;

  const steps: NextStep[] = [
    { id: 'first', ...FIRST_STEP[analysis.band], band: analysis.band, actions: [], platforms: [] },
    {
      id: 'evidence',
      title: 'Save the evidence',
      body: 'Take screenshots and keep the sender’s number or profile URL, links, payment instructions, receipts and dates before blocking or deleting anything.',
      actions: [],
      platforms: [],
    },
    {
      id: 'nccia',
      title: 'Report to NCCIA (successor to FIA NR3C)',
      body: 'Pakistan’s National Cyber Crime Investigation Agency now handles cybercrime complaints. Use its online form, call the 24/7 helpline, email the helpdesk, use Pakistan Citizen Portal, or visit the nearest Cybercrime Reporting Centre.',
      actions: [
        { ...OFFICIAL_LINKS.ncciaComplaint, kind: 'external', primary: true },
        { label: `Call ${NCCIA_HELPLINE}`, href: `tel:${NCCIA_HELPLINE}`, kind: 'tel' },
        { label: NCCIA_EMAIL, href: `mailto:${NCCIA_EMAIL}`, kind: 'mailto' },
        { ...OFFICIAL_LINKS.citizenPortal, kind: 'external' },
      ],
      platforms: [],
    },
    {
      id: 'platform',
      title: `Report it on ${onePlatform ? onePlatform.name : 'the platform where it appeared'}`,
      body: 'Use the platform’s own report tool so it can review and remove the account or post.',
      actions: [],
      platforms: platformList.map(({ name, href, how }) => ({ name, href, how })),
    },
    {
      id: 'already-paid',
      title: 'Already paid or shared details?',
      body: 'Call your bank or mobile-wallet provider immediately through its official helpline, change exposed passwords, and report to NCCIA quickly. Ignore anyone offering to recover the money for another fee.',
      actions: [],
      platforms: [],
    },
  ];

  if (OVERSEAS_CUES.test(text)) {
    steps.push({
      id: 'beoe',
      title: 'Overseas recruitment complaint',
      body: 'Report the recruiter to BE&OE as well as NCCIA.',
      actions: [{ ...OFFICIAL_LINKS.beoeComplaints, kind: 'external' }],
      platforms: [],
    });
  }

  return steps;
}
