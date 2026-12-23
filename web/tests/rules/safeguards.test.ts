// The v1 safeguards: negation, one count per rule, educational context, limited context.

import { describe, expect, it } from 'vitest';
import { snippet } from '../../src/rules/safeguards';
import { analyze } from '../../src/rules/score';
import type { Evidence } from '../../src/rules/types';

const marked = (e: Evidence) => e.text.slice(e.matchStart, e.matchEnd);

describe('evidence', () => {
  it('marks exactly the matched words inside the snippet', () => {
    const result = analyze('Dear student, please send the OTP you received to our officer now.');
    const evidence = result.flags.find((f) => f.id === 'credentials-otp')?.evidence[0];
    expect(evidence && marked(evidence)).toBe('send the OTP');
  });
  it('keeps the mark exact when the context has extra spaces and line breaks', () => {
    const text = 'Hello   there,\n\n   kindly   pay the   fee   now   please.';
    const index = text.indexOf('pay');
    const length = 'pay the   fee'.length;
    const e = snippet(text, index, length);
    expect(marked(e)).toBe('pay the fee');
    expect(e.text).not.toMatch(/\s{2,}|^\s|\s$/);
  });
  it('marks the link itself for a suspicious URL', () => {
    const result = analyze('Apply here: https://bit.ly/apply-now');
    const evidence = result.flags.find((f) => f.id === 'suspicious-url')?.evidence[0];
    expect(evidence && marked(evidence)).toBe('https://bit.ly/apply-now');
  });
  it('marks a match for every rule that fires', () => {
    const result = analyze(
      'Pay an application fee and send your OTP and send your CNIC and guarantee selection and deposit to activate tasks and act now and earn PKR 150,000 per month easy remote tasks; contact only WhatsApp; kindly revert back; https://bit.ly/hec; email jobs.desk@gmail.com',
    );
    for (const flag of result.flags) {
      for (const e of flag.evidence) {
        expect(marked(e).length, flag.id).toBeGreaterThan(0);
        expect(e.matchEnd).toBeLessThanOrEqual(e.text.length);
      }
    }
  });
});

const ids = (text: string) => analyze(text).flags.map((flag) => flag.id);

describe('negation', () => {
  it('does not flag "never share your OTP"', () => {
    expect(ids('For your safety, never share your OTP with anyone.')).toEqual([]);
  });
  it('does not flag "do not send your CNIC"', () => {
    expect(ids('Do not send your CNIC to anyone on social media.')).toEqual([]);
  });
  it('does not flag "do not pay"', () => {
    expect(ids('Do not pay any agent for this form.')).toEqual([]);
  });
  it('suppresses all negated forms in one message (v1 test)', () => {
    expect(ids('No application fee. Never share your OTP. No guaranteed selection. Do not pay.')).toEqual([]);
  });
  it('keeps a real request in another sentence of the same message (v1 test)', () => {
    const result = analyze(
      'No application fee. Pay a registration fee today. Never share your OTP. Send your CNIC for verification. No guaranteed selection. Selection is guaranteed.',
    );
    const found = result.flags.map((f) => f.id);
    expect(found).toContain('fees');
    expect(found).toContain('identity-bank');
    expect(found).toContain('guaranteed-outcomes');
    expect(found).not.toContain('credentials-otp');
    expect(result.flags.find((f) => f.id === 'fees')?.evidence).toHaveLength(1);
  });
  it('treats "but" as the start of a new clause', () => {
    expect(ids('There is no admission fee, but pay the processing fee now.')).toContain('fees');
  });
  // Fixed v1 quirk: a colon did not start a new clause, so "Not" leaked into it.
  it('treats a colon as the start of a new clause', () => {
    expect(ids('Not a scam: apply now for a guaranteed visa.')).toContain('guaranteed-outcomes');
    expect(ids('No fee: pay PKR 5,000 to the agent to continue.')).toContain('fees');
  });
  it('still applies negation after a colon', () => {
    expect(ids('Important: never share your OTP with anyone.')).toEqual([]);
  });
  it('does not split a clause at the colon in a link or a time', () => {
    expect(ids('Never pay at 5:30 pm the registration fee.')).not.toContain('fees');
  });
});

describe('one count per rule', () => {
  it('adds each rule once however often it matches (v1 test)', () => {
    const result = analyze('Pay an application fee. Pay a registration fee. Send your OTP and share your password.');
    expect(result.flags.map((f) => f.id)).toEqual(['fees', 'credentials-otp']);
    expect(result.rawScore).toBe(25 + 35);
    expect(result.flags.find((f) => f.id === 'fees')?.evidence).toHaveLength(2);
    expect(result.flags.find((f) => f.id === 'credentials-otp')?.evidence).toHaveLength(2);
  });
  it('gives one piece of evidence when two patterns hit the same words', () => {
    // "pay the processing fee" and "processing fee ... today" overlap.
    const result = analyze('Please pay the processing fee today to continue.');
    expect(result.flags.find((f) => f.id === 'fees')?.evidence).toHaveLength(1);
  });
});

describe('educational context', () => {
  it('does not score a guide that discusses scams (v1 test)', () => {
    expect(
      ids('This guide discusses application fees, OTP safety, CNIC privacy, guaranteed selection myths, urgency, and WhatsApp scams.'),
    ).toEqual([]);
  });
  it('does not score a guarantee mentioned as a myth', () => {
    expect(ids('A common myth is the guaranteed visa from an agent.')).toEqual([]);
  });
  it('still scores a guarantee when the same sentence asks for action', () => {
    // "scam" alone would make it educational; "apply" in the same sentence overrides that.
    expect(ids('Scam-free offer: apply now for a guaranteed visa.')).toContain('guaranteed-outcomes');
  });
});

describe('limited context', () => {
  it('marks a very short message (v1 test)', () => {
    expect(analyze('hello').limitedContext).toBe(true);
  });
  it('marks a link-only message (v1 test)', () => {
    expect(analyze('https://usefp.org').limitedContext).toBe(true);
  });
  it('does not mark a longer message (v1 test)', () => {
    expect(analyze('This is a longer message with enough context to review safely.').limitedContext).toBe(false);
  });
  it('uses 30 characters as the cut-off', () => {
    expect(analyze('a'.repeat(29)).limitedContext).toBe(true);
    expect(analyze('a'.repeat(30)).limitedContext).toBe(false);
  });
  it('ignores surrounding whitespace when measuring length', () => {
    expect(analyze(`   ${'a'.repeat(29)}   `).limitedContext).toBe(true);
  });
});
