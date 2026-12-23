// Finds links and email addresses in pasted text. Ported from v1 rules.js.
// Links are only parsed as strings; nothing here opens or fetches them.

import type { Link } from '../rules/types';
import { hasKnownEnding } from './lists';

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

interface LinkMatch {
  link: Link;
  index: number;
  length: number;
}

/**
 * Replaces each email address with spaces, so "student.help@gmail.com" is not read
 * as a link. An "@" inside a URL (https://user@host) is left alone: that is the
 * hidden-destination trick, and the suspicious-URL rule must still see it.
 */
function maskEmails(text: string): string {
  return text.replace(EMAIL_PATTERN, (email, _domain, index: number) => {
    // Start of the whitespace-separated word that contains the match.
    const tokenStart = text.slice(0, index).search(/\S*$/);
    const token = text.slice(tokenStart, index + email.length);
    return /^[([<"']*(?:https?:\/\/|www\.)/i.test(token) ? email : ' '.repeat(email.length);
  });
}

/**
 * Every link match in the text, in order, duplicates included.
 * A bare domain (no http:// or www.) must end in a known ending, so a missing
 * space after a full stop ("fee.Pay") is not mistaken for a link.
 */
function findLinkMatches(text: string): LinkMatch[] {
  const masked = maskEmails(text);
  const found: LinkMatch[] = [];
  for (const pattern of [URL_PATTERN, IP_URL_PATTERN]) {
    for (const match of masked.matchAll(pattern)) {
      const link = parseUrl(match[0]);
      if (!link) continue;
      const explicit = /^(?:https?:\/\/|www\.)/i.test(match[0]);
      const isIp = /^(?:\d{1,3}\.){3}\d{1,3}$/.test(link.hostname);
      if (!explicit && !isIp && !hasKnownEnding(link.hostname)) continue;
      found.push({ link, index: match.index ?? 0, length: match[0].length });
    }
  }
  return found.sort((a, b) => a.index - b.index);
}

/** All links in the text, in the order they appear, without duplicates. */
export function extractLinks(text: string): Link[] {
  const unique: Link[] = [];
  const seen = new Set<string>();
  for (const { link } of findLinkMatches(text)) {
    const key = `${link.raw}|${link.hostname}`;
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(link);
    }
  }
  return unique;
}

/** True when the text has at least one link and nothing else but punctuation. */
export function isLinkOnly(text: string): boolean {
  const matches = findLinkMatches(text);
  if (matches.length === 0) return false;
  // Mark every character inside a link; two patterns can match the same span.
  const covered = new Array<boolean>(text.length).fill(false);
  for (const { index, length } of matches) covered.fill(true, index, index + length);
  let rest = '';
  for (let i = 0; i < text.length; i += 1) if (!covered[i]) rest += text[i];
  return rest.replace(/[\s.,!?;:()[\]{}<>]+/g, '') === '';
}

/** All email addresses in the text, without duplicates. */
export function extractEmails(text: string): string[] {
  return [...new Set([...text.matchAll(EMAIL_PATTERN)].map((match) => match[0]))];
}

export function hasEmailAddress(text: string): boolean {
  // A fresh non-global copy, because .test() on a global regex keeps state between calls.
  return new RegExp(EMAIL_PATTERN.source, 'i').test(text);
}
