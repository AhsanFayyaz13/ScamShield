import { describe, expect, it } from 'vitest';
import { publicSuffix, registrableDomain, siteLabel } from '../../src/domain/registrable';

describe('registrableDomain', () => {
  it('handles two-part endings such as gov.pk and gov.uk (v1 test)', () => {
    expect(registrableDomain('scholarship.hec.gov.pk')).toBe('hec.gov.pk');
    expect(registrableDomain('cscuk.fcdo.gov.uk')).toBe('fcdo.gov.uk');
    expect(registrableDomain('example.com.pk')).toBe('example.com.pk');
  });
  it('handles one-part endings (v1 test)', () => {
    expect(registrableDomain('visa.vfsglobal.com')).toBe('vfsglobal.com');
    expect(registrableDomain('a.b.c.example.org')).toBe('example.org');
  });
  it('assigns the subdomain trick to the real owner', () => {
    expect(registrableDomain('hec.gov.pk.scholarship-award.com')).toBe('scholarship-award.com');
  });
  it('leaves short hosts as they are and ignores a trailing dot', () => {
    expect(registrableDomain('usefp.org')).toBe('usefp.org');
    expect(registrableDomain('apply.usefp.org.')).toBe('usefp.org');
  });
  it('lowercases the result', () => {
    expect(registrableDomain('Apply.HEC.gov.PK')).toBe('hec.gov.pk');
  });
  it('treats an ending missing from the list as one part (known limit of the hand list)', () => {
    // "edu.example" is not in the list, so the last two labels are taken.
    expect(registrableDomain('school.edu.example')).toBe('edu.example');
  });
});

describe('publicSuffix and siteLabel', () => {
  it('splits a host into name and ending', () => {
    expect(publicSuffix('apply.hec.gov.pk')).toBe('gov.pk');
    expect(siteLabel('apply.hec.gov.pk')).toBe('hec');
    expect(publicSuffix('chevening.org')).toBe('org');
    expect(siteLabel('chevening.org')).toBe('chevening');
  });
});
