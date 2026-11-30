// The v1 safeguards: negation, one count per rule, educational context, limited context.

import { describe, expect, it } from 'vitest';
import { analyze } from '../../src/rules/score';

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
