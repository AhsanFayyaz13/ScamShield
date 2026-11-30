// The official directory (PDF section 6) and the visa destinations.

import { describe, expect, it } from 'vitest';
import {
  DIRECTORY_CHECKED,
  OFFICIAL_DIRECTORY,
  SERVICE_CENTRE_CAUTION,
  VISA_DESTINATIONS,
} from '../../src/domain/directory';
import { checkWebsite } from '../../src/domain/websiteCheck';

const check = (input: string) => checkWebsite(input, OFFICIAL_DIRECTORY);
const hostOf = (url: string) => new URL(url).hostname.replace(/^www\./, '');
const onDomains = (host: string, domains: readonly string[]) =>
  domains.some((d) => host === d || host.endsWith(`.${d}`));

describe('visa destinations', () => {
  it('covers the 12 destinations in PDF section 6, in order', () => {
    expect(VISA_DESTINATIONS.map((d) => d.name)).toEqual([
      'United Kingdom', 'United States', 'Canada', 'Australia', 'Germany', 'Italy',
      'France', 'Spain', 'Türkiye', 'China', 'Saudi Arabia', 'United Arab Emirates',
    ]);
  });

  it('records the date the research was checked', () => {
    expect(DIRECTORY_CHECKED).toBe('2026-11-07');
  });

  it('gives every destination an info page, application route, embassy link, warning and recognised domains', () => {
    for (const d of VISA_DESTINATIONS) {
      for (const url of [d.info, d.apply, d.embassy, d.warningUrl]) expect(url, d.id).toMatch(/^https:\/\//);
      expect(d.warning.length, d.id).toBeGreaterThan(0);
      expect(d.cities.length, d.id).toBeGreaterThan(0);
      expect(d.domains.length, d.id).toBeGreaterThan(0);
    }
  });

  it('only links to domains that destination recognises', () => {
    for (const d of VISA_DESTINATIONS) {
      const urls = [d.info, d.apply, d.embassy, d.warningUrl, d.centreUrl, d.registryUrl].filter((u): u is string => !!u);
      for (const url of urls) {
        // Adviser registries can live on another government domain of the same country.
        if (url === d.registryUrl) continue;
        expect(onDomains(hostOf(url), d.domains), `${d.id}: ${url}`).toBe(true);
      }
    }
  });

  it('keeps caveats where no operator or registry is verified (UAE, Saudi Arabia)', () => {
    const uae = VISA_DESTINATIONS.find((d) => d.id === 'uae')!;
    expect(uae.centreUrl).toBeNull();
    expect(uae.centre).toMatch(/No Pakistan-based visa-centre operator verified/);
    expect(VISA_DESTINATIONS.find((d) => d.id === 'saudi')!.centre).toMatch(/not confirmed/);
  });

  it('never calls an operator trusted or safe', () => {
    expect(JSON.stringify(VISA_DESTINATIONS)).not.toMatch(/\btrusted\b|\bsafe\b/i);
  });
});

describe('official directory', () => {
  it('includes the scholarship and reporting sources from PDF sections 7 and 8', () => {
    const domains = OFFICIAL_DIRECTORY.map((e) => e.domain);
    for (const d of ['hec.gov.pk', 'usefp.org', 'chevening.org', 'daad.de', 'cscuk.fcdo.gov.uk', 'erasmus-plus.ec.europa.eu', 'nccia.gov.pk', 'beoe.gov.pk', 'fia.gov.pk', 'oec.gov.pk']) {
      expect(domains).toContain(d);
    }
  });

  it('lists each domain once', () => {
    const domains = OFFICIAL_DIRECTORY.map((e) => e.domain);
    expect(new Set(domains).size).toBe(domains.length);
  });

  it('recognises every listed domain as official', () => {
    for (const entry of OFFICIAL_DIRECTORY) {
      expect(check(entry.domain).status, entry.domain).toBe('official');
    }
  });

  it('recognises every visa link as official', () => {
    for (const d of VISA_DESTINATIONS) {
      for (const url of [d.info, d.apply, d.embassy, d.centreUrl].filter((u): u is string => !!u)) {
        expect(check(url).status, url).toBe('official');
      }
    }
  });

  it('matches gov.uk itself, not only www.gov.uk (v1 bug)', () => {
    expect(check('https://www.gov.uk/apply-to-come-to-the-uk').status).toBe('official');
  });

  it('adds the "cannot decide or guarantee" caution to service operators', () => {
    const result = check('https://visa.vfsglobal.com/pak/en/gbr/');
    expect(result.official?.name).toBe('VFS Global (service operator)');
    expect(result.signals.find((s) => s.kind === 'caution')?.text).toBe(SERVICE_CENTRE_CAUTION);
  });

  it('accepts a subdomain but keeps the complete hostname for display', () => {
    const result = check('https://scholarships.hec.gov.pk/apply');
    expect(result.status).toBe('official');
    expect(result.parsed).toMatchObject({ hostname: 'scholarships.hec.gov.pk' });
  });

  it('flags imitations of real directory entries', () => {
    expect(check('https://hec.gov.pk.scholarship-award.com').status).toBe('lookalike');
    expect(check('vfsg1obal.com').status).toBe('lookalike');
    expect(check('chevening.com').status).toBe('lookalike');
    expect(check('usefp-scholarships.xyz').status).toBe('lookalike');
  });

  it('does not use country names as brands', () => {
    expect(check('canadianuniversity.ca').signals.map((s) => s.kind)).not.toContain('brand');
  });

  it('leaves common unrelated sites as unknown, not lookalikes', () => {
    for (const site of ['google.com', 'linkedin.com', 'facebook.com', 'daraz.pk', 'nust.edu.pk', 'pu.edu.pk', 'example.com']) {
      expect(check(site).status, site).toBe('unknown');
    }
  });
});
