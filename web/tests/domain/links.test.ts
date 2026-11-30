// Link extraction and official-domain matching. Links are parsed as text only.

import { describe, expect, it } from 'vitest';
import { KNOWN_OFFICIAL_DOMAINS, hostIsKnownOfficial } from '../../src/domain/links';
import { analyze } from '../../src/rules/score';

describe('official domain list', () => {
  it('includes the v1 scholarship and reporting domains (v1 test)', () => {
    for (const domain of [
      'hec.gov.pk',
      'usefp.org',
      'chevening.org',
      'daad.de',
      'cscuk.fcdo.gov.uk',
      'erasmus-plus.ec.europa.eu',
      'nccia.gov.pk',
    ]) {
      expect(KNOWN_OFFICIAL_DOMAINS).toContain(domain);
    }
  });
});

describe('hostIsKnownOfficial', () => {
  it('accepts an exact domain and its subdomains (v1 test)', () => {
    expect(hostIsKnownOfficial('hec.gov.pk')).toBe(true);
    expect(hostIsKnownOfficial('apply.hec.gov.pk')).toBe(true);
    expect(hostIsKnownOfficial('www.hec.gov.pk')).toBe(true);
  });
  it('rejects a real name placed before another domain (v1 test)', () => {
    expect(hostIsKnownOfficial('hec.gov.pk.evil.com')).toBe(false);
    expect(hostIsKnownOfficial('hec.gov.pk.scholarship-award.example')).toBe(false);
  });
  it('rejects a lookalike that only ends with the same letters', () => {
    expect(hostIsKnownOfficial('fakehec.gov.pk')).toBe(false);
  });
});

describe('extracted links', () => {
  it('finds links with and without a protocol (v1 test)', () => {
    const result = analyze('Official: https://hec.gov.pk/apply and usefp.org/programme.');
    expect(result.links).toEqual([
      { hostname: 'hec.gov.pk', knownOfficial: true, usesHttps: true },
      { hostname: 'usefp.org', knownOfficial: true, usesHttps: false },
    ]);
    expect(result.flags.map((f) => f.id)).not.toContain('suspicious-url');
  });
  it('compares subdomains exactly (v1 test)', () => {
    const result = analyze('https://apply.hec.gov.pk https://hec.gov.pk.evil.com');
    expect(result.links[0]?.knownOfficial).toBe(true);
    expect(result.links[1]?.knownOfficial).toBe(false);
  });
  it('flags a real name placed before another domain (v1 test)', () => {
    const result = analyze('https://hec.gov.pk.evil.com');
    expect(result.links[0]?.knownOfficial).toBe(false);
    expect(result.flags.map((f) => f.id)).toContain('suspicious-url');
  });
  it('never lowers the score for an official domain', () => {
    const withoutLink = analyze('Pay the registration fee now to keep your place.');
    const withLink = analyze('Pay the registration fee now to keep your place. https://hec.gov.pk');
    expect(withLink.score).toBe(withoutLink.score);
  });

  // v1 quirk, kept on purpose and pinned here: the part of an email address before
  // the @ is read as a bare domain. To be fixed in a separate task.
  it('v1 quirk: reads "student.help" in an email address as a link', () => {
    const result = analyze('Send your CV to student.help@gmail.com for this internship.');
    expect(result.links.map((link) => link.hostname)).toEqual(['student.help']);
  });
});
