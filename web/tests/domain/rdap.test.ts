import { describe, expect, it, vi } from 'vitest';
import { describeAge, lookupDomainAge } from '../../src/domain/rdap';

const NOW = new Date('2026-12-23T00:00:00Z');
const registeredOn = (eventDate: string) => ({ events: [{ eventAction: 'registration', eventDate }] });
const reply = (status: number, body: unknown = {}) =>
  vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(body), { status }));

describe('describeAge', () => {
  it('warns about a new domain', () => {
    const age = describeAge(registeredOn('2026-12-01T00:00:00Z'), NOW);
    expect(age.level).toBe('warning');
    expect(age.text).toContain('1 December 2026 (22 days ago)');
  });
  it('does not call an old domain proof of anything', () => {
    const age = describeAge(registeredOn('2001-01-01T00:00:00Z'), NOW);
    expect(age.level).toBe('info');
    expect(age.text).toContain('not proof');
  });
  it('copes with a reply that has no date', () => {
    expect(describeAge({ events: [] }, NOW).text).toContain('could not be looked up');
    expect(describeAge(null, NOW).text).toContain('could not be looked up');
  });
});

describe('lookupDomainAge', () => {
  it('sends only the domain name, with no referrer or cookies', async () => {
    const fetcher = reply(200, registeredOn('2020-01-01T00:00:00Z'));
    await lookupDomainAge('example.com', fetcher, NOW);
    const [url, options] = fetcher.mock.calls[0]!;
    expect(url).toBe('https://rdap.org/domain/example.com');
    expect(options).toMatchObject({ credentials: 'omit', referrerPolicy: 'no-referrer' });
    expect(options?.body).toBeUndefined();
  });
  it('warns when there is no record', async () => {
    expect((await lookupDomainAge('nothing.example', reply(404), NOW)).level).toBe('warning');
  });
  it('copes with a network failure', async () => {
    const fetcher = vi.fn<typeof fetch>().mockRejectedValue(new TypeError('offline'));
    expect((await lookupDomainAge('example.com', fetcher, NOW)).text).toContain('could not be looked up');
  });
});
