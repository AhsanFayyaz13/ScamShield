// One test per website-check case. The directory below is a small test fixture,
// like v1's; the real directory comes with the visa-directory task.

import { afterEach, describe, expect, it, vi } from 'vitest';
import type { DirectoryEntry, WebsiteCheck } from '../../src/domain/types';
import { checkWebsite, findOfficial, parseWebsiteInput } from '../../src/domain/websiteCheck';

const directory: DirectoryEntry[] = [
  { domain: 'hec.gov.pk', name: 'Higher Education Commission', brands: ['hec'] },
  { domain: 'chevening.org', name: 'Chevening', brands: ['chevening'] },
  { domain: 'vfsglobal.com', name: 'VFS Global', brands: ['vfs', 'vfsglobal'] },
  { domain: 'usembassy.gov', name: 'U.S. Embassy', brands: ['usembassy'] },
  { domain: 'cscuk.fcdo.gov.uk', name: 'Commonwealth Scholarship Commission', brands: ['cscuk'] },
];

const check = (input: string) => checkWebsite(input, directory);
const kinds = (result: WebsiteCheck) => result.signals.map((signal) => signal.kind);

describe('parseWebsiteInput', () => {
  it('parses a full URL and drops www (v1 test)', () => {
    const parsed = parseWebsiteInput('https://www.hec.gov.pk/apply?x=1');
    expect(parsed).toMatchObject({ ok: true, hostname: 'hec.gov.pk', path: '/apply?x=1', insecure: false });
  });
  it('parses a bare domain with a path (v1 test)', () => {
    expect(parseWebsiteInput('visa.vfsglobal.com/pak/en/gbr')).toMatchObject({ ok: true, hostname: 'visa.vfsglobal.com' });
  });
  it('takes the domain from an email address (v1 test)', () => {
    expect(parseWebsiteInput('officer@chevening-awards.com')).toMatchObject({
      ok: true,
      hostname: 'chevening-awards.com',
      fromEmail: true,
    });
  });
  it('strips brackets and trailing punctuation copied from a message', () => {
    expect(parseWebsiteInput('(usefp.org).')).toMatchObject({ ok: true, hostname: 'usefp.org' });
  });
  it('rejects empty input, other schemes and non-addresses (v1 test)', () => {
    expect(parseWebsiteInput('')).toEqual({ ok: false, reason: 'empty' });
    expect(parseWebsiteInput('ftp://example.com')).toEqual({ ok: false, reason: 'unsupported' });
    expect(parseWebsiteInput('localhost')).toEqual({ ok: false, reason: 'invalid' });
    expect(parseWebsiteInput('not a website')).toEqual({ ok: false, reason: 'invalid' });
  });
  it('returns status "invalid" with no signals for bad input', () => {
    expect(check('')).toMatchObject({ status: 'invalid', signals: [] });
  });
});

describe('exact official-domain matching', () => {
  it('accepts the exact domain', () => {
    const result = check('hec.gov.pk');
    expect(result.status).toBe('official');
    expect(result.official?.domain).toBe('hec.gov.pk');
    expect(kinds(result)[0]).toBe('official');
  });
  it('accepts a subdomain of an official domain (v1 test)', () => {
    const result = check('https://scholarship.hec.gov.pk/login');
    expect(result.status).toBe('official');
    expect(result.official?.domain).toBe('hec.gov.pk');
    expect(check('visa.vfsglobal.com/pak/en/gbr').status).toBe('official');
  });
  it('always adds the "a real website does not make a message genuine" note (v1 test)', () => {
    expect(kinds(check('https://scholarship.hec.gov.pk/login'))).toContain('message-caveat');
  });
  it('prefers the most specific matching entry', () => {
    const nested: DirectoryEntry[] = [
      { domain: 'gov.uk', name: 'GOV.UK' },
      { domain: 'cscuk.fcdo.gov.uk', name: 'Commonwealth Scholarship Commission' },
    ];
    expect(findOfficial('apply.cscuk.fcdo.gov.uk', nested)?.name).toBe('Commonwealth Scholarship Commission');
  });
  it('shows an entry’s caution text', () => {
    const withCaution: DirectoryEntry[] = [{ domain: 'usefp.org', name: 'USEFP', caution: 'Check the current call dates.' }];
    const result = checkWebsite('usefp.org', withCaution);
    expect(result.signals.find((s) => s.kind === 'caution')?.text).toBe('Check the current call dates.');
  });
  it('warns about http:// even on an official domain', () => {
    const result = check('http://hec.gov.pk');
    expect(result.status).toBe('official');
    expect(kinds(result)).toContain('http');
  });
});

describe('subdomain trick', () => {
  it('assigns hec.gov.pk.scholarship-award.com to scholarship-award.com (v1 test)', () => {
    const result = check('https://hec.gov.pk.scholarship-award.com');
    expect(result.status).toBe('lookalike');
    expect(result.parsed).toMatchObject({ registrable: 'scholarship-award.com' });
    expect(kinds(result)).toContain('prefix');
    expect(result.signals.find((s) => s.kind === 'prefix')?.text).toContain('scholarship-award.com');
  });
});

describe('lookalikes', () => {
  it('flags the same name with a different ending (v1 test)', () => {
    expect(kinds(check('chevening.com'))).toContain('suffix');
  });
  it('flags a one-letter typo (v1 test)', () => {
    expect(kinds(check('chevenning.org'))).toContain('typo');
  });
  it('flags look-alike characters (v1 test)', () => {
    expect(kinds(check('vfsg1obal.com'))).toContain('homoglyph');
  });
  it('flags brand misuse (v1 test)', () => {
    expect(kinds(check('vfs-visa-pakistan.com'))).toContain('brand');
    expect(kinds(check('hec-scholarship.pk'))).toContain('brand');
  });
  it('flags a brand used in a subdomain', () => {
    expect(kinds(check('chevening.apply-now.example'))).toContain('brand');
  });
  it('marks every lookalike as "lookalike" (v1 test)', () => {
    for (const input of ['chevening.com', 'chevenning.org', 'us-embassy.com', 'vfsg1obal.com', 'vfs-visa-pakistan.com']) {
      expect(check(input).status, input).toBe('lookalike');
    }
  });
  it('does not flag an unrelated word that contains a short brand (v1 test)', () => {
    const result = check('checkersportal.com');
    expect(kinds(result)).not.toContain('brand');
    expect(result.status).toBe('unknown');
  });
  it('names the organisation being imitated', () => {
    const signal = check('chevening.com').signals.find((s) => s.kind === 'suffix');
    expect(signal?.imitates?.domain).toBe('chevening.org');
  });
});

describe('hyphenated imitations', () => {
  it('flags a real name with a hyphen added (v1 test)', () => {
    const result = check('us-embassy.com');
    expect(kinds(result)).toContain('hyphen');
    expect(result.status).toBe('lookalike');
  });
});

describe('punycode', () => {
  it('flags an xn-- host (v1 test)', () => {
    const result = check('https://xn--hec-5qa.example');
    expect(kinds(result)).toContain('punycode');
    expect(result.status).toBe('lookalike');
  });
  it('flags non-Latin look-alike letters, which the URL parser turns into punycode', () => {
    // "сhevening" with a Cyrillic "с".
    expect(kinds(check('https://сhevening.org'))).toContain('punycode');
  });
});

describe('IP hosts', () => {
  it('flags a numeric address (v1 test)', () => {
    const result = check('http://192.0.2.10/pay');
    expect(kinds(result)).toContain('ip');
    expect(result.status).toBe('lookalike');
  });
  it('does not run lookalike checks on an IP', () => {
    expect(kinds(check('192.0.2.10'))).toEqual(['ip']);
  });
});

describe('hidden destination with @', () => {
  it('flags credentials before the host (v1 test)', () => {
    const result = check('https://hec.gov.pk@evil.example');
    expect(result.parsed).toMatchObject({ hostname: 'evil.example', hasCredentials: true });
    expect(kinds(result)).toContain('credentials');
    expect(result.status).toBe('lookalike');
  });
});

describe('shorteners', () => {
  it('flags a link shortener (v1 test)', () => {
    expect(kinds(check('bit.ly/visa-form'))).toContain('shortener');
  });
  it('flags a shortener that only the website check knows', () => {
    expect(kinds(check('https://cutt.ly/abc'))).toContain('shortener');
  });
});

describe('free hosting', () => {
  it('flags a free site builder subdomain (v1 test)', () => {
    const result = check('scholarship-apply.blogspot.com');
    expect(kinds(result)).toContain('free-host');
    expect(result.signals.find((s) => s.kind === 'free-host')?.text).toContain('Blogger');
  });
  it('flags a form or chat link (v1 test)', () => {
    expect(kinds(check('forms.gle/abc'))).toContain('free-host');
    expect(kinds(check('https://wa.me/0000000000'))).toContain('free-host');
  });
  it('flags a full host listed on its own, such as sites.google.com', () => {
    expect(kinds(check('https://sites.google.com/view/scholarship-form'))).toContain('free-host');
  });
});

describe('personal email domains', () => {
  it('flags an email address at a personal provider (v1 test)', () => {
    expect(kinds(check('visa.desk@gmail.com'))).toContain('personal-email');
  });
  it('does not flag an organisation’s own email domain', () => {
    expect(kinds(check('officer@university.example'))).not.toContain('personal-email');
  });
  // v1 behaviour, pinned: only email addresses get this signal, not the provider's website.
  it('does not flag the provider as a website', () => {
    expect(kinds(check('gmail.com'))).not.toContain('personal-email');
  });
});

describe('other v1 signals', () => {
  it('flags "gov" in a name that is not a government domain (v1 test)', () => {
    expect(kinds(check('pakistan-gov-jobs.online'))).toContain('fake-gov');
  });
  it('does not flag a real .gov.pk domain as fake-gov', () => {
    expect(kinds(check('example.gov.pk'))).not.toContain('fake-gov');
  });
  it('flags a name strung together from lure words', () => {
    expect(kinds(check('visa-portal-online.com'))).toContain('keyword');
  });
  it('notes a cheap ending as info only, not danger', () => {
    const result = check('randomname.xyz');
    expect(result.signals).toEqual([expect.objectContaining({ kind: 'tld', level: 'info' })]);
    expect(result.status).toBe('unknown');
  });
  it('warns about http:// on an unknown site', () => {
    expect(kinds(check('http://example.com'))).toContain('http');
  });
  it('marks an unknown .gov.pk domain as restricted but unverified (v1 test)', () => {
    const result = check('example.gov.pk');
    expect(result.status).toBe('unknown');
    expect(kinds(result)).toContain('restricted');
  });
  it('drops the restricted note when the .gov.pk domain imitates an entry', () => {
    const result = check('chevenning.gov.pk');
    expect(kinds(result)).toContain('typo');
    expect(kinds(result)).not.toContain('restricted');
  });
  it('gives an unknown, ordinary domain no signals', () => {
    expect(check('example.com')).toMatchObject({ status: 'unknown', signals: [] });
  });
});

describe('links are text only', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('never calls fetch, for any kind of input', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    for (const input of [
      'https://hec.gov.pk',
      'https://hec.gov.pk.scholarship-award.com',
      'http://192.0.2.10/pay',
      'bit.ly/visa-form',
      'visa.desk@gmail.com',
    ]) {
      check(input);
    }
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});
