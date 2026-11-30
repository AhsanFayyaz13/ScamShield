// Checks a website address or email address against the official directory.
// Ported from v1 website-check.js. Pure functions: nothing here opens, fetches or
// visits a website. "official" means the domain matches the directory; it does not
// prove that a message, payment request or person using that website is genuine.

import { lookalikeSignals, LURE_WORDS } from './lookalike';
import { publicSuffix, registrableDomain, RESTRICTED_SUFFIXES, siteLabel } from './registrable';
import type { DirectoryEntry, InvalidWebsite, ParsedWebsite, Signal, WebsiteCheck } from './types';

// Note: these two lists are longer than the ones the rules use (domain/links.ts).
// v1 had the same split; it is kept for now and listed as a quirk to fix separately.
export const WEBSITE_URL_SHORTENERS: ReadonlySet<string> = new Set([
  'bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'buff.ly', 'rb.gy', 'shorturl.at',
  'cutt.ly', 'tiny.cc', 'rebrand.ly', 's.id', 'shorturl.com', 'lnkd.in',
]);

export const WEBSITE_PERSONAL_EMAIL_DOMAINS: ReadonlySet<string> = new Set([
  'gmail.com', 'googlemail.com', 'yahoo.com', 'yahoo.co.uk', 'hotmail.com', 'outlook.com',
  'live.com', 'icloud.com', 'proton.me', 'protonmail.com', 'mail.com', 'aol.com', 'gmx.com',
  'yandex.com',
]);

/** Free site builders, forms and chat links, with the service name shown to the user. */
export const FREE_HOSTS: ReadonlyMap<string, string> = new Map([
  ['blogspot.com', 'Blogger'], ['wordpress.com', 'WordPress.com'], ['wixsite.com', 'Wix'],
  ['weebly.com', 'Weebly'], ['github.io', 'GitHub Pages'], ['netlify.app', 'Netlify'],
  ['vercel.app', 'Vercel'], ['web.app', 'Firebase'], ['firebaseapp.com', 'Firebase'],
  ['000webhostapp.com', '000webhost'], ['carrd.co', 'Carrd'], ['webflow.io', 'Webflow'],
  ['framer.website', 'Framer'], ['godaddysites.com', 'GoDaddy Sites'],
  ['business.site', 'Google Business Site'], ['sites.google.com', 'Google Sites'],
  ['forms.gle', 'Google Forms'], ['docs.google.com', 'Google Docs/Forms'],
  ['form.jotform.com', 'Jotform'], ['jotform.com', 'Jotform'], ['typeform.com', 'Typeform'],
  ['linktr.ee', 'Linktree'], ['wa.me', 'WhatsApp link'], ['t.me', 'Telegram link'],
  ['chat.whatsapp.com', 'WhatsApp group'],
]);

/** Cheap endings often used for short-lived sites. Shown as info only, never as proof. */
export const CHEAP_TLDS: ReadonlySet<string> = new Set([
  'xyz', 'top', 'click', 'live', 'online', 'site', 'icu', 'buzz', 'shop', 'store', 'cfd', 'sbs',
  'rest', 'monster', 'lol', 'quest', 'cyou', 'bond', 'win', 'loan', 'work', 'support', 'help',
]);

function hostMatches(hostname: string, domain: string): boolean {
  return hostname === domain || hostname.endsWith(`.${domain}`);
}

/** Accepts a URL, a bare domain or an email address, and splits it into parts. */
export function parseWebsiteInput(raw: string): ParsedWebsite | InvalidWebsite {
  const original = raw.trim();
  if (!original) return { ok: false, reason: 'empty' };

  // Strip brackets and trailing punctuation picked up when copying from a message.
  let text = original.replace(/^[<(["']+|[>)\]"'.,;!?]+$/g, '');

  // For an email address, check its domain.
  let fromEmail = false;
  const emailMatch = /^(?:mailto:)?[^\s@/]+@([^\s@/]+\.[a-z]{2,})$/i.exec(text);
  if (emailMatch?.[1]) {
    text = emailMatch[1];
    fromEmail = true;
  }

  const hasScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(text);
  if (hasScheme && !/^https?:\/\//i.test(text)) return { ok: false, reason: 'unsupported' };
  const insecure = /^http:\/\//i.test(text);

  try {
    // The URL class only parses the string; it makes no network request.
    const url = new URL(hasScheme ? text : `https://${text}`);
    const hostname = url.hostname.toLowerCase().replace(/^www\./, '').replace(/\.$/, '');
    if (!hostname || (!hostname.includes('.') && !hostname.startsWith('['))) {
      return { ok: false, reason: 'invalid' };
    }
    return {
      ok: true,
      original,
      hostname,
      registrable: registrableDomain(hostname),
      path: `${url.pathname === '/' ? '' : url.pathname}${url.search}`,
      hasCredentials: Boolean(url.username || url.password),
      insecure,
      fromEmail,
      isIp: /^(?:\d{1,3}\.){3}\d{1,3}$/.test(hostname) || hostname.startsWith('['),
    };
  } catch {
    return { ok: false, reason: 'invalid' };
  }
}

/** The directory entry this host belongs to, preferring the most specific domain. */
export function findOfficial(hostname: string, directory: readonly DirectoryEntry[]): DirectoryEntry | null {
  const matches = directory
    .filter((entry) => hostMatches(hostname, entry.domain))
    .sort((a, b) => b.domain.length - a.domain.length);
  return matches[0] ?? null;
}

export function checkWebsite(rawInput: string, directory: readonly DirectoryEntry[]): WebsiteCheck {
  const parsed = parseWebsiteInput(rawInput);
  if (!parsed.ok) return { status: 'invalid', parsed, official: null, signals: [] };

  const signals: Signal[] = [];
  const host = parsed.hostname;
  const reg = parsed.registrable;
  const tld = host.split('.').at(-1) ?? '';
  const official = parsed.isIp ? null : findOfficial(host, directory);

  if (parsed.hasCredentials) {
    signals.push({ level: 'danger', kind: 'credentials', text: 'The link hides its real destination using an “@” sign. Everything before “@” is ignored by the browser.' });
  }
  if (parsed.isIp) {
    signals.push({ level: 'danger', kind: 'ip', text: 'The link uses a raw IP address instead of a name. Official organisations do not send students to numeric addresses.' });
  }
  if (host.includes('xn--')) {
    signals.push({ level: 'danger', kind: 'punycode', text: 'The domain contains special international characters (punycode “xn--”), a technique used to imitate real names with look-alike letters.' });
  }

  if (official) {
    signals.unshift({ level: 'good', kind: 'official', text: `Exact match with ${official.name}’s verified domain (${official.domain}).` });
    if (parsed.insecure) {
      signals.push({ level: 'warning', kind: 'http', text: 'The link starts with http:// rather than https://. Type the official address yourself to use the secure version.' });
    }
    if (official.caution) signals.push({ level: 'info', kind: 'caution', text: official.caution });
    // A real domain never clears a message: scammers link to real sites too.
    signals.push({ level: 'info', kind: 'message-caveat', text: 'A real website does not make a message genuine. Scammers often link to real sites, then ask you to pay or send documents somewhere else.' });
    return { status: parsed.hasCredentials ? 'lookalike' : 'official', parsed, official, signals };
  }

  const imitation = parsed.isIp ? [] : lookalikeSignals(parsed, directory);
  signals.push(...imitation);

  if (parsed.fromEmail && WEBSITE_PERSONAL_EMAIL_DOMAINS.has(reg)) {
    signals.push({ level: 'warning', kind: 'personal-email', text: `${reg} is a free personal email service. Scholarship bodies, embassies and visa centres use their own official domains.` });
  }
  if (WEBSITE_URL_SHORTENERS.has(reg) || WEBSITE_URL_SHORTENERS.has(host)) {
    signals.push({ level: 'warning', kind: 'shortener', text: 'This is a link shortener, which hides the real destination. Ask for the full official address or find the page yourself.' });
  }
  const freeHost = FREE_HOSTS.get(host) ?? FREE_HOSTS.get(reg);
  if (freeHost) {
    signals.push({ level: 'warning', kind: 'free-host', text: `This is hosted on ${freeHost}, which anyone can use for free. Official application portals are not run from free site builders, forms or chat links.` });
  }

  // "gov" in the name, but not a real government ending such as .gov.pk.
  const withoutGovEnding = host.replace(/\.(gov|gc|govt)\.[a-z]{2}$/, '');
  if (
    /(?:^|[^a-z])(gov|govt|government)(?:[^a-z]|$)/.test(withoutGovEnding) &&
    !/\.gov\.[a-z]{2}$|\.gc\.ca$|\.govt\.nz$/.test(host)
  ) {
    signals.push({ level: 'warning', kind: 'fake-gov', text: 'The name contains “gov” or “government”, but the domain is not a government domain ending such as .gov.pk.' });
  }

  const label = siteLabel(host);
  const lures = LURE_WORDS.filter((word) => word.length > 3 && label.includes(word));
  if (lures.length >= 2 || (lures.length > 0 && label.includes('-'))) {
    signals.push({ level: 'warning', kind: 'keyword', text: `The name strings together keywords (${lures.slice(0, 3).join(', ')}). Throwaway scam sites often use names like this to look official.` });
  }
  if (CHEAP_TLDS.has(tld)) {
    signals.push({ level: 'info', kind: 'tld', text: `The .${tld} ending is cheap and often used for short-lived sites. This alone is not proof of a scam.` });
  }
  if (parsed.insecure) {
    signals.push({ level: 'warning', kind: 'http', text: 'The link uses http:// with no encryption. Never enter passwords, CNIC or card details on such a page.' });
  }
  const restricted = RESTRICTED_SUFFIXES[publicSuffix(host)];
  if (restricted && imitation.length === 0) {
    signals.push({ level: 'info', kind: 'restricted', text: `${restricted} This domain is not in our directory, so still confirm that it belongs to the organisation named in the message.` });
  }

  const hasDanger = signals.some((signal) => signal.level === 'danger');
  return { status: hasDanger ? 'lookalike' : 'unknown', parsed, official: null, signals };
}
