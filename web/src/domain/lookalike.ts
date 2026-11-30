// Detects addresses that imitate an official domain. Ported from v1 website-check.js.

import { publicSuffix, registrableDomain, siteLabel } from './registrable';
import type { DirectoryEntry, ParsedWebsite, Signal, SignalKind } from './types';

/** Words scammers add to a borrowed name, e.g. "hecportal" or "vfs-visa". */
export const LURE_WORDS: readonly string[] = [
  'scholarship', 'scholarships', 'visa', 'visas', 'apply', 'portal', 'verify', 'verification',
  'award', 'grant', 'jobs', 'career', 'careers', 'recruit', 'recruitment', 'immigration',
  'embassy', 'consulate', 'appointment', 'official', 'online', 'login', 'pakistan', 'pk',
  'gov', 'govt', 'help', 'support',
];

// Characters that look alike. Both names are mapped the same way before comparing,
// so "vfsg1obal" and "vfsglobal" become equal.
const HOMOGLYPHS: readonly (readonly [RegExp, string])[] = [
  [/0/g, 'o'],
  [/1/g, 'l'],
  [/3/g, 'e'],
  [/5/g, 's'],
  [/rn/g, 'm'],
  [/vv/g, 'w'],
  [/i/g, 'l'],
];

export function normalizeLabel(label: string): string {
  let out = label.toLowerCase();
  for (const [pattern, replacement] of HOMOGLYPHS) out = out.replace(pattern, replacement);
  return out.replace(/-/g, '');
}

/**
 * Number of single-character edits (insert, delete, change, or swap two neighbours)
 * to turn a into b. Used to catch typo-squatting such as "chevenning".
 */
export function editDistance(a: string, b: string): number {
  const d: number[][] = Array.from({ length: a.length + 1 }, (_, i) =>
    Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)),
  );
  for (let i = 1; i <= a.length; i += 1) {
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost);
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) {
        d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1);
      }
    }
  }
  return d[a.length][b.length];
}

/**
 * Does a hostname label use a brand name? Long brands (5+ letters) count anywhere.
 * Short ones such as "hec" must stand alone or sit next to a lure word, so that
 * "checkersportal" is not mistaken for HEC.
 */
export function brandAppears(label: string, brand: string): boolean {
  if (!brand) return false;
  if (brand.length >= 5) return label.includes(brand);
  const tokens = label.split(/[^a-z]+/).filter(Boolean);
  if (tokens.includes(brand)) return true;
  return LURE_WORDS.some(
    (word) =>
      label === `${brand}${word}` ||
      label === `${word}${brand}` ||
      label.startsWith(`${brand}${word}`) ||
      label.endsWith(`${word}${brand}`),
  );
}

/** All the ways this address imitates a directory entry. At most one signal per entry. */
export function lookalikeSignals(parsed: ParsedWebsite, directory: readonly DirectoryEntry[]): Signal[] {
  const signals: Signal[] = [];
  const host = parsed.hostname;
  const reg = parsed.registrable;
  const label = siteLabel(host);
  const normalized = normalizeLabel(label);
  const suffix = publicSuffix(host);
  const seen = new Set<string>();
  const add = (entry: DirectoryEntry, text: string, kind: SignalKind) => {
    const key = `${entry.domain}|${kind}`;
    if (seen.has(key)) return;
    seen.add(key);
    signals.push({ level: 'danger', kind, text, imitates: entry });
  };

  for (const entry of directory) {
    const entryReg = registrableDomain(entry.domain);
    const entryLabel = siteLabel(entry.domain);
    const entrySuffix = publicSuffix(entry.domain);
    // Same owner, so not an imitation.
    if (reg === entryReg) continue;

    // The subdomain trick: a real name at the front, someone else's domain at the end.
    if (
      host.startsWith(`${entry.domain}.`) ||
      host.includes(`.${entry.domain}.`) ||
      host.startsWith(`${entryReg}.`) ||
      host.includes(`.${entryReg}.`)
    ) {
      add(entry, `The address starts with “${entry.domain}” but the website is actually ${reg}. Scammers put a real name at the front to hide the true domain.`, 'prefix');
      continue;
    }

    // Same name, different ending: chevening.com instead of chevening.org.
    if (entryLabel.length >= 3 && label === entryLabel && suffix !== entrySuffix) {
      add(entry, `Same name as ${entry.name}, but a different ending: .${suffix} instead of .${entrySuffix}. ${entry.name}’s verified site is ${entry.domain}.`, 'suffix');
      continue;
    }

    if (entryLabel.length >= 4 && label !== entryLabel) {
      const distance = editDistance(normalized, normalizeLabel(entryLabel));
      // Longer names get one more allowed typo.
      const allowed = entryLabel.length >= 8 ? 2 : 1;
      if (distance > 0 && distance <= allowed) {
        add(entry, `“${label}” is only ${distance === 1 ? 'one character' : 'two characters'} different from “${entryLabel}” (${entry.domain}). This is a common typo-squatting trick.`, 'typo');
        continue;
      }
      // Equal after normalising: either a hyphen was added or look-alike characters were used.
      if (distance === 0) {
        const hyphenOnly = label.replace(/-/g, '') === entryLabel;
        add(
          entry,
          hyphenOnly
            ? `“${label}” is the name “${entryLabel}” with a hyphen added. ${entry.name}’s verified site is ${entry.domain}.`
            : `“${label}” uses look-alike characters (such as 0 for o or 1 for l) to imitate ${entry.domain}.`,
          hyphenOnly ? 'hyphen' : 'homoglyph',
        );
        continue;
      }
    }

    // A brand name in the registrable label or in any subdomain label.
    const subdomainLabels = host.split('.').slice(0, -reg.split('.').length);
    for (const brand of entry.brands ?? []) {
      if (brandAppears(label, brand) || subdomainLabels.some((part) => brandAppears(part, brand))) {
        add(entry, `Uses the name “${brand}” but is not ${entry.name}’s verified domain (${entry.domain}).`, 'brand');
        break;
      }
    }
  }
  return signals;
}
