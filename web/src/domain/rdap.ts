// The only network call in ScamShield: when the user clicks "Check domain age",
// ask the public registration database (RDAP) when the domain was registered.
// Only the domain name is sent. The website itself is never opened.

/** rdap.org forwards to the registry that runs each ending. */
export const RDAP_ENDPOINT = 'https://rdap.org/domain/';

/**
 * Every server a lookup may reach. The built page's security policy allows these
 * and nothing else (vite.config.ts). Other endings fail and show the manual link.
 */
export const RDAP_HOSTS: readonly string[] = [
  'rdap.org',
  'rdap.verisign.com', // .com .net
  'rdap.publicinterestregistry.org', // .org
  'rdap.centralnic.com', // .xyz .site and others
  'rdap.zdnsgtld.com', // .top
  'rdap.radix.host', // .online .store
  'rdap.identitydigital.services', // .info and others
  'rdap.nominet.uk', // .uk
  'pubapi.registry.google', // .dev .app
];

/** Below this age a domain is called new. A judgement call, not a standard. */
export const NEW_DOMAIN_DAYS = 180;

export interface AgeResult {
  level: 'warning' | 'info';
  text: string;
}

interface RdapResponse {
  events?: { eventAction?: string; eventDate?: string }[];
}

const UNAVAILABLE: AgeResult = {
  level: 'info',
  text: 'The registration date could not be looked up. Try ICANN Lookup from the checklist below.',
};

export function describeAge(data: unknown, now: Date): AgeResult {
  const events = (data as RdapResponse | null)?.events;
  const date = Array.isArray(events) ? events.find((e) => e.eventAction === 'registration')?.eventDate : undefined;
  const registered = new Date(date ?? '');
  if (Number.isNaN(registered.getTime())) return UNAVAILABLE;

  const days = Math.max(0, Math.floor((now.getTime() - registered.getTime()) / 86_400_000));
  const when = registered.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const summary = `Registered on ${when} (${days.toLocaleString('en-GB')} days ago).`;
  return days < NEW_DOMAIN_DAYS
    ? { level: 'warning', text: `${summary} This is a new domain. Be very careful if the message claims to be an established organisation.` }
    : { level: 'info', text: `${summary} An older domain is not proof that the message is genuine.` };
}

export async function lookupDomainAge(domain: string, fetcher: typeof fetch = fetch, now = new Date()): Promise<AgeResult> {
  try {
    const response = await fetcher(RDAP_ENDPOINT + encodeURIComponent(domain), {
      credentials: 'omit',
      referrerPolicy: 'no-referrer',
      signal: AbortSignal.timeout(10_000),
    });
    if (response.status === 404) {
      return { level: 'warning', text: 'No registration record was found for this domain. Check the spelling, and do not trust it until you can confirm it exists.' };
    }
    return response.ok ? describeAge(await response.json(), now) : UNAVAILABLE;
  } catch {
    return UNAVAILABLE;
  }
}
