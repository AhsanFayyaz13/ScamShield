// Works out the "registrable domain": the part of a hostname that one owner registers.
// In hec.gov.pk.scholarship-award.com, that is scholarship-award.com, not HEC.
// Ported from v1. Uses a hand-written list of two-part endings instead of the full
// Public Suffix List, to avoid a dependency; unusual endings are treated as one part.

const MULTI_PART_SUFFIXES: ReadonlySet<string> = new Set([
  'gov.pk', 'edu.pk', 'com.pk', 'org.pk', 'net.pk', 'web.pk', 'fam.pk', 'biz.pk',
  'gok.pk', 'gop.pk', 'gos.pk', 'gkp.pk', 'gob.pk',
  'co.uk', 'gov.uk', 'ac.uk', 'org.uk', 'ltd.uk', 'plc.uk', 'me.uk', 'net.uk',
  'com.au', 'gov.au', 'edu.au', 'org.au', 'net.au',
  'gc.ca', 'co.nz', 'govt.nz', 'ac.nz',
  'gov.sa', 'com.sa', 'edu.sa', 'org.sa', 'net.sa',
  'gov.ae', 'com.ae', 'ac.ae', 'org.ae', 'net.ae',
  'gov.tr', 'com.tr', 'edu.tr', 'org.tr', 'net.tr', 'gen.tr',
  'gov.cn', 'com.cn', 'edu.cn', 'org.cn', 'net.cn',
  'com.my', 'gov.my', 'edu.my', 'co.in', 'gov.in', 'ac.in',
  'com.qa', 'gov.qa', 'edu.qa', 'com.om', 'gov.om', 'com.kw', 'gov.kw', 'com.bh', 'gov.bh',
]);

/** Endings only certain bodies may register, with the reason shown to the user. */
export const RESTRICTED_SUFFIXES: Readonly<Record<string, string>> = {
  'gov.pk': 'PKNIC reserves .gov.pk for Pakistani government bodies.',
};

export function registrableDomain(hostname: string): string {
  const labels = hostname.toLowerCase().replace(/\.$/, '').split('.').filter(Boolean);
  if (labels.length <= 2) return labels.join('.');
  const lastTwo = labels.slice(-2).join('.');
  return MULTI_PART_SUFFIXES.has(lastTwo) ? labels.slice(-3).join('.') : lastTwo;
}

/** The ending after the registrable name, e.g. "gov.pk" for hec.gov.pk. */
export function publicSuffix(hostname: string): string {
  return registrableDomain(hostname).split('.').slice(1).join('.');
}

/** The registrable name without its ending, e.g. "hec" for apply.hec.gov.pk. */
export function siteLabel(hostname: string): string {
  return registrableDomain(hostname).split('.')[0] ?? '';
}
