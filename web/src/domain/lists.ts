// Shared lists used by both the message rules and the website check.
// v1 kept two different copies of the first two lists; v2 uses one of each.

export const URL_SHORTENERS: ReadonlySet<string> = new Set([
  'bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'buff.ly', 'rb.gy', 'shorturl.at',
  'cutt.ly', 'tiny.cc', 'rebrand.ly', 's.id', 'shorturl.com', 'lnkd.in',
]);

export const PERSONAL_EMAIL_DOMAINS: ReadonlySet<string> = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.co.uk', 'hotmail.com', 'outlook.com',
  'live.com', 'icloud.com', 'proton.me', 'protonmail.com', 'mail.com', 'aol.com', 'gmx.com',
  'yandex.com',
]);

/** Cheap endings often used for short-lived sites. Shown as info only, never as proof. */
export const CHEAP_TLDS: ReadonlySet<string> = new Set([
  'xyz', 'top', 'click', 'live', 'online', 'site', 'icu', 'buzz', 'shop', 'store', 'cfd', 'sbs',
  'rest', 'monster', 'lol', 'quest', 'cyou', 'bond', 'win', 'loan', 'work', 'support', 'help',
]);

/**
 * Endings accepted for a bare domain written without http:// or www.
 * Without this list, a missing space after a full stop ("fee.Pay") would be read
 * as a link. Every two-letter country ending is also accepted (see hasKnownEnding).
 * Links that start with http:// or www. are always accepted, whatever the ending.
 */
const COMMON_TLDS: ReadonlySet<string> = new Set([
  'com', 'net', 'org', 'edu', 'gov', 'mil', 'int', 'info', 'biz', 'pro', 'name', 'mobi',
  'io', 'app', 'dev', 'tech', 'cloud', 'page', 'website', 'web', 'space', 'site', 'online',
  'store', 'shop', 'club', 'vip', 'link', 'fun', 'ink', 'news', 'jobs', 'careers', 'education',
  'academy', 'global', 'world', 'agency', 'services', 'solutions', 'today', 'center', 'email',
  ...CHEAP_TLDS,
]);

export function hasKnownEnding(hostname: string): boolean {
  const tld = hostname.split('.').at(-1) ?? '';
  return /^[a-z]{2}$/.test(tld) || COMMON_TLDS.has(tld);
}
