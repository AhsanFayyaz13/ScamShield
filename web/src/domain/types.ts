// Types for the website check. Everything is worked out from the address as text.

/** One verified organisation in the official directory. */
export interface DirectoryEntry {
  /** The verified domain, e.g. "hec.gov.pk". Subdomains of it also count. */
  domain: string;
  name: string;
  /** Short names scammers borrow, e.g. ["hec"]. Used to spot brand misuse. */
  brands?: readonly string[];
  /** Extra advice shown when this entry matches. */
  caution?: string;
}

export type SignalLevel = 'good' | 'info' | 'warning' | 'danger';

export type SignalKind =
  | 'official'
  | 'message-caveat'
  | 'caution'
  | 'http'
  | 'credentials'
  | 'ip'
  | 'punycode'
  | 'prefix'
  | 'suffix'
  | 'typo'
  | 'hyphen'
  | 'homoglyph'
  | 'brand'
  | 'personal-email'
  | 'shortener'
  | 'free-host'
  | 'fake-gov'
  | 'keyword'
  | 'tld'
  | 'restricted';

export interface Signal {
  level: SignalLevel;
  kind: SignalKind;
  /** Plain-language explanation shown to the user. */
  text: string;
  /** For look-alike signals: the organisation being imitated. */
  imitates?: DirectoryEntry;
}

export interface ParsedWebsite {
  ok: true;
  original: string;
  /** Lowercased host without "www." */
  hostname: string;
  /** The part someone actually registers, e.g. "scholarship-award.com". */
  registrable: string;
  path: string;
  /** A user name or password before the host, as in https://hec.gov.pk@evil.example */
  hasCredentials: boolean;
  /** The input started with http:// */
  insecure: boolean;
  /** The input was an email address; the host is its domain. */
  fromEmail: boolean;
  isIp: boolean;
}

export interface InvalidWebsite {
  ok: false;
  reason: 'empty' | 'unsupported' | 'invalid';
}

export type WebsiteCheck =
  | { status: 'invalid'; parsed: InvalidWebsite; official: null; signals: Signal[] }
  | {
      status: 'official' | 'lookalike' | 'unknown';
      parsed: ParsedWebsite;
      official: DirectoryEntry | null;
      signals: Signal[];
    };
