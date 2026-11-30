// Finds links and email addresses in pasted text. Ported from v1 rules.js.
// Links are only parsed as strings; nothing here opens or fetches them.

import type { Link } from '../rules/types';

export const KNOWN_OFFICIAL_DOMAINS: readonly string[] = [
  'hec.gov.pk',
  'usefp.org',
  'chevening.org',
  'daad.de',
  'cscuk.fcdo.gov.uk',
  'erasmus-plus.ec.europa.eu',
  'nccia.gov.pk',
  // Pakistan public-sector sources that are useful in this checker.
  'pakistan.gov.pk',
  'nadra.gov.pk',
  'fia.gov.pk',
  'fbr.gov.pk',
  'punjab.gov.pk',
  'sindh.gov.pk',
  'kp.gov.pk',
  'balochistan.gov.pk',
];

export const PERSONAL_EMAIL_DOMAINS: ReadonlySet<string> = new Set([
  'gmail.com',
  'googlemail.com',
  'yahoo.com',
  'yahoo.co.uk',
  'hotmail.com',
  'outlook.com',
  'live.com',
  'icloud.com',
  'proton.me',
  'protonmail.com',
  'mail.com',
]);

export const URL_SHORTENERS: ReadonlySet<string> = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'ow.ly',
  'is.gd',
  'buff.ly',
  'rb.gy',
  'shorturl.at',
]);

/** Institution names that scammers put inside unrelated hostnames. */
export const INSTITUTION_BRANDS: readonly (readonly [string, readonly string[]])[] = [
  ['HEC', ['hec']],
  ['USEFP/Fulbright', ['usefp', 'fulbright']],
  ['Chevening', ['chevening']],
  ['DAAD', ['daad']],
  ['Commonwealth/Chevening', ['cscuk', 'commonwealth']],
  ['Erasmus+', ['erasmus']],
  ['NCCIA', ['nccia']],
];

// Either an explicit http(s)/www link, or a bare domain such as usefp.org/apply.
// The lookbehind stops the domain inside an email address (after @) being read as a link.
export const URL_PATTERN =
  /(?:https?:\/\/|www\.)[^\s<>"']+|(?<![@\w])(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+(?:[a-z]{2,})(?::\d+)?(?:\/[^\s<>"']*)?/gi;

// URL_PATTERN needs letters in the last label, so IP hosts need their own pattern.
export const IP_URL_PATTERN = /(?:https?:\/\/)?(?:\d{1,3}\.){3}\d{1,3}(?::\d+)?(?:\/[^\s<>"']*)?/gi;

// Group 1 is the email's domain.
export const EMAIL_PATTERN =
  /[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@([a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+)/gi;

/** Strips brackets before and punctuation after a link, e.g. "(usefp.org)." */
function cleanUrlToken(token: string): string {
  return token.replace(/^[([{<]+/, '').replace(/[.,!?;:'")\]}>]+$/, '');
}

/** Exact official domain or a subdomain of one. "hec.gov.pk.evil.com" is not official. */
export function hostIsKnownOfficial(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
  return KNOWN_OFFICIAL_DOMAINS.some((domain) => host === domain || host.endsWith(`.${domain}`));
}

function parseUrl(raw: string): Link | null {
  const token = cleanUrlToken(raw);
  if (!token) return null;
  const usesHttps = /^https:\/\//i.test(token);
  const withProtocol = /^https?:\/\//i.test(token) ? token : `https://${token}`;
  try {
    // The URL class only parses the string; it makes no network request.
    const parsed = new URL(withProtocol);
    if (!parsed.hostname) return null;
    return {
      raw: token,
      hostname: parsed.hostname.toLowerCase().replace(/\.$/, ''),
      knownOfficial: hostIsKnownOfficial(parsed.hostname),
      usesHttps,
      username: parsed.username,
    };
  } catch {
    return null;
  }
}

/** All links in the text, in the order they appear, without duplicates. */
export function extractLinks(text: string): Link[] {
  const found: (Link & { index: number })[] = [];
  for (const pattern of [URL_PATTERN, IP_URL_PATTERN]) {
    for (const match of text.matchAll(pattern)) {
      const parsed = parseUrl(match[0]);
      if (parsed) found.push({ ...parsed, index: match.index ?? 0 });
    }
  }
  found.sort((a, b) => a.index - b.index);

  const unique: Link[] = [];
  const seen = new Set<string>();
  for (const { index: _index, ...link } of found) {
    const key = `${link.raw}|${link.hostname}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(link);
    }
  }
  return unique;
}

/** True when the text has at least one link and nothing else but punctuation. */
export function isLinkOnly(text: string, links: Link[]): boolean {
  if (links.length === 0) return false;
  const rest = text
    .replace(URL_PATTERN, '')
    .replace(IP_URL_PATTERN, '')
    .replace(/[\s.,!?;:()[\]{}<>]+/g, '');
  return rest === '';
}

export function hasEmailAddress(text: string): boolean {
  // A fresh non-global copy, because .test() on a global regex keeps state between calls.
  return new RegExp(EMAIL_PATTERN.source, 'i').test(text);
}
