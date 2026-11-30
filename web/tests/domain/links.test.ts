// Link extraction and official-domain matching. Links are parsed as text only.

import { describe, expect, it } from 'vitest';
import {
  KNOWN_OFFICIAL_DOMAINS,
  extractEmails,
  extractLinks,
  hostIsKnownOfficial,
  isLinkOnly,
} from '../../src/domain/links';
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

  // Fixed v1 quirk: the part of an email address before the @ was read as a link.
  it('does not read an email address as a link', () => {
    const result = analyze('Send your CV to student.help@gmail.com for this internship.');
    expect(result.links).toEqual([]);
  });
  it('still reads an @ inside a URL as hidden credentials, even on a new line', () => {
    const result = analyze('Log in here:\nhttps://hec.gov.pk@portal.example/login');
    expect(result.links.map((l) => l.hostname)).toEqual(['portal.example']);
    expect(result.flags.map((f) => f.id)).toContain('suspicious-url');
  });
});

describe('bare domains', () => {
  // Fixed v1 quirk: any ending was accepted, so typos became links.
  it('ignores a missing space after a full stop', () => {
    expect(extractLinks('Please pay the fee.Pay before Friday.')).toEqual([]);
    expect(extractLinks('Attached the CV.Final version follows.')).toEqual([]);
  });
  it('accepts common and country endings', () => {
    expect(extractLinks('usefp.org/apply hec.gov.pk scholarship-award.xyz').map((l) => l.hostname)).toEqual([
      'usefp.org',
      'hec.gov.pk',
      'scholarship-award.xyz',
    ]);
  });
  it('accepts any ending when the link starts with http:// or www.', () => {
    expect(extractLinks('https://portal.unusualending').map((l) => l.hostname)).toEqual(['portal.unusualending']);
    expect(extractLinks('www.portal.unusualending').map((l) => l.hostname)).toEqual(['www.portal.unusualending']);
  });
  it('still finds IP hosts', () => {
    expect(extractLinks('pay at 192.0.2.10/pay').map((l) => l.hostname)).toEqual(['192.0.2.10']);
  });
});

describe('isLinkOnly', () => {
  it('is true for one or more links with only punctuation around them', () => {
    expect(isLinkOnly('https://usefp.org')).toBe(true);
    expect(isLinkOnly('(https://usefp.org) https://usefp.org.')).toBe(true);
    expect(isLinkOnly('http://192.0.2.10/pay')).toBe(true);
  });
  it('is false when there is any other text or an email address', () => {
    expect(isLinkOnly('Apply at https://usefp.org')).toBe(false);
    expect(isLinkOnly('desk@gmail.com')).toBe(false);
    expect(isLinkOnly('No links here')).toBe(false);
  });
});

describe('extractEmails', () => {
  it('finds each email address once', () => {
    expect(extractEmails('Write to a.b@gmail.com or a.b@gmail.com, cc office@university.example')).toEqual([
      'a.b@gmail.com',
      'office@university.example',
    ]);
  });
});
