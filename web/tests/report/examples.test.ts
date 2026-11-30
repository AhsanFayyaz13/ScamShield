import { describe, expect, it } from 'vitest';
import { EXAMPLES, findExample } from '../../src/report/examples';
import { analyze } from '../../src/rules/score';

describe('built-in examples', () => {
  it('has two scam and two legitimate-looking examples (v1 test)', () => {
    expect(EXAMPLES.map((e) => e.type)).toEqual(['scam', 'scam', 'legitimate-looking', 'legitimate-looking']);
  });

  it('scores High, High, Low, Low (v1 test)', () => {
    expect(EXAMPLES.map((e) => analyze(e.text).band)).toEqual(['High', 'High', 'Low', 'Low']);
  });

  it('reads the USEFP link as official and does not flag it (v1 test)', () => {
    const result = analyze(EXAMPLES[2]!.text);
    expect(result.links[0]).toMatchObject({ hostname: 'usefp.org', knownOfficial: true });
    expect(result.flags.map((f) => f.id)).not.toContain('suspicious-url');
  });

  it('keeps the WhatsApp-only flag on the first example after removing the phone number', () => {
    expect(analyze(EXAMPLES[0]!.text).flags.map((f) => f.id)).toContain('whatsapp-only');
  });

  // CLAUDE.md: no real phone numbers, CNICs or account numbers anywhere in the repo.
  it('contains no phone, CNIC, card or IBAN numbers', () => {
    for (const { id, text } of EXAMPLES) {
      expect(text, id).not.toMatch(/(?:\+92|\b0)\s?3\d{2}[\s-]?\d{7}\b/); // Pakistani mobile
      expect(text, id).not.toMatch(/\b\d{5}-?\d{7}-?\d\b/); // CNIC
      expect(text, id).not.toMatch(/\b(?:\d[ -]?){13,19}\b/); // card-like
      expect(text, id).not.toMatch(/\bPK\d{2}[A-Z]{4}\d+/i); // IBAN
    }
  });

  it('finds an example by its text, ignoring surrounding whitespace', () => {
    expect(findExample(`  ${EXAMPLES[1]!.text}\n`)?.id).toBe('remote-task-deposit');
    expect(findExample('Some other message')).toBeUndefined();
  });
});
