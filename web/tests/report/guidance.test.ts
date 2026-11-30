// The verification checklist and "what to do next" branches.

import { describe, expect, it } from 'vitest';
import { buildChecklist } from '../../src/report/checklist';
import { buildNextSteps } from '../../src/report/nextSteps';
import { analyze } from '../../src/rules/score';

const checklistIds = (text: string) => buildChecklist(analyze(text), text).map((item) => item.id);
const steps = (text: string) => buildNextSteps(analyze(text), text);

describe('verification checklist', () => {
  it('always has the official-site, domain and contact items, in that order', () => {
    expect(checklistIds('This is an ordinary message about a seminar next week.')).toEqual(['official', 'domain', 'contact']);
  });
  it('adds the fee item when a fee or deposit is requested', () => {
    expect(checklistIds('Please pay the registration fee to confirm your seat.')).toContain('fee');
    expect(checklistIds('Recharge your wallet with 5,000 to unlock the next tasks.')).toContain('fee');
  });
  it('adds the overseas recruiter item for overseas jobs and visas', () => {
    expect(checklistIds('Driver jobs in Saudi Arabia, visa and ticket arranged by our agency.')).toContain('oep');
  });
  it('links official scholarship sources for scholarship messages', () => {
    const item = buildChecklist(analyze('HEC scholarship awarded, apply soon.'), 'HEC scholarship awarded, apply soon.')[0];
    expect(item?.links.map((l) => l.label)).toContain('HEC scholarships');
  });
  it('links the National Jobs Portal for government recruitment', () => {
    const text = 'Federal ministry recruitment drive, apply through the form.';
    expect(buildChecklist(analyze(text), text)[0]?.links.map((l) => l.label)).toContain('National Jobs Portal');
  });
  // PDF §6: domain age is not fetched; the user is sent to ICANN Lookup and PKNIC.
  it('points to ICANN Lookup and PKNIC for domain age, always', () => {
    const item = buildChecklist(analyze('An ordinary message.'), 'An ordinary message.').find((i) => i.id === 'domain');
    expect(item?.links.map((l) => l.href)).toEqual(['https://lookup.icann.org/', 'https://www.pknic.net.pk/']);
  });
  it('lists the message’s domains to look up', () => {
    const text = 'Apply at https://hec-scholarship.example and https://bit.ly/abc today.';
    const domainItem = buildChecklist(analyze(text), text).find((i) => i.id === 'domain');
    expect(domainItem?.domains).toEqual(['hec-scholarship.example', 'bit.ly']);
    expect(domainItem?.body).toMatch(/^Copy only the domain shown below/);
  });
});

describe('what to do next', () => {
  it('starts with a step that matches the band', () => {
    expect(steps('Pay an application fee and send your OTP.')[0]).toMatchObject({ band: 'High', title: 'Do not engage further' });
    expect(steps('Pay an application fee and act now today.')[0]).toMatchObject({ band: 'Medium', title: 'Verify before you respond' });
    expect(steps('This is an ordinary message about a seminar next week.')[0]).toMatchObject({ band: 'Low', title: 'Verify anyway' });
  });
  it('always includes evidence, NCCIA, platform and already-paid steps', () => {
    expect(steps('This is an ordinary message about a seminar next week.').map((s) => s.id)).toEqual([
      'first',
      'evidence',
      'nccia',
      'platform',
      'already-paid',
    ]);
  });
  it('gives NCCIA’s form, helpline, email and Citizen Portal', () => {
    const nccia = steps('This is an ordinary message about a seminar next week.').find((s) => s.id === 'nccia');
    expect(nccia?.actions.map((a) => a.href)).toEqual([
      'https://complaint.nccia.gov.pk/',
      'tel:1799',
      'mailto:helpdesk@nccia.gov.pk',
      'https://web.citizenportal.gov.pk',
    ]);
    expect(nccia?.actions[0]?.primary).toBe(true);
  });
  it('names the platform when the message shows exactly one', () => {
    const platform = steps('Apply now for this job; contact only WhatsApp.').find((s) => s.id === 'platform');
    expect(platform?.title).toBe('Report it on WhatsApp');
    expect(platform?.platforms.map((p) => p.name)).toEqual(['WhatsApp']);
  });
  it('lists the four main platforms when it cannot tell', () => {
    const platform = steps('This is an ordinary message about a seminar next week.').find((s) => s.id === 'platform');
    expect(platform?.title).toBe('Report it on the platform where it appeared');
    expect(platform?.platforms.map((p) => p.name)).toEqual(['WhatsApp', 'Facebook', 'Instagram', 'LinkedIn']);
  });
  it('adds the BE&OE step for overseas recruitment', () => {
    const ids = steps('Driver jobs in Dubai, work permit arranged by our agency.').map((s) => s.id);
    expect(ids).toContain('beoe');
  });
});
