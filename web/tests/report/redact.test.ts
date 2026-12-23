// Every number here is made up.

import { describe, expect, it } from 'vitest';
import { buildReport } from '../../src/report/model';
import { redact } from '../../src/report/redact';
import cases from '../fixtures/redaction.json';

describe('redact', () => {
  // The same cases run against the Python copy in ml/tests, so the two stay alike.
  it.each(cases as [string, string][])('%s', (input, expected) => {
    expect(redact(input)).toBe(expected);
  });
});

describe('copied report', () => {
  const text = 'Send your CNIC 00000-0000000-0 to hr.team@gmail.com or call 0300-0000000 today.';
  const { shareText } = buildReport(text);

  it('contains no personal numbers or email names', () => {
    expect(shareText).not.toMatch(/00000-0000000-0|0300-0000000|hr\.team/);
  });
  it('lists the warning signs and the disclaimer', () => {
    expect(shareText).toContain('Identity or bank-detail request (+20)');
    expect(shareText).toContain('not proof');
  });
});

describe('domain age button', () => {
  const ageDomains = (text: string) => buildReport(text).websiteChecks.map((site) => site.ageDomain);

  it('sends only the registrable domain', () => {
    expect(ageDomains('https://apply.hec-award.com/form?cnic=1')).toEqual(['hec-award.com']);
  });
  it('is not offered for .pk, IP addresses or free hosts', () => {
    expect(ageDomains('hec.gov.pk http://192.0.2.1/x scholarship.blogspot.com')).toEqual([null, null, null]);
  });
});
