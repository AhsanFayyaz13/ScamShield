// Weights, the 100 cap and the Low/Medium/High bands.

import { describe, expect, it } from 'vitest';
import { RULES } from '../../src/rules/rules';
import { WEIGHTS, analyze, bandFor } from '../../src/rules/score';
import weightsFile from '../../src/rules/weights.v1.json';

describe('weights.v1.json', () => {
  it('holds the v1 PDF section 5 weights, plus the v2 easy-money rule', () => {
    expect(weightsFile.weights).toEqual({
      fees: 25,
      'credentials-otp': 35,
      'identity-bank': 20,
      'guaranteed-outcomes': 20,
      'task-deposits': 30,
      urgency: 10,
      'personal-email': 10,
      'whatsapp-only': 10,
      'implausible-pay': 15,
      'sloppy-phrasing': 5,
      'suspicious-url': 20,
      'easy-money': 20,
    });
  });
  it('has one weight per rule and no extras', () => {
    expect(Object.keys(WEIGHTS).sort()).toEqual(RULES.map((rule) => rule.id).sort());
  });
  it('is what a matched rule adds to the score', () => {
    const result = analyze('Send the OTP you received to verify your account.');
    expect(result.flags[0]?.weight).toBe(35);
    expect(result.score).toBe(35);
  });
});

describe('bands', () => {
  // Every v1 weight is a multiple of 5, so a message can never score exactly
  // 14 or 39. The edges are therefore tested on bandFor directly.
  it('puts 0 and 14 in Low', () => {
    expect(bandFor(0)).toBe('Low');
    expect(bandFor(14)).toBe('Low');
  });
  it('puts 15 and 39 in Medium', () => {
    expect(bandFor(15)).toBe('Medium');
    expect(bandFor(39)).toBe('Medium');
  });
  it('puts 40 and 100 in High', () => {
    expect(bandFor(40)).toBe('High');
    expect(bandFor(100)).toBe('High');
  });

  it('scores a real message at 10 as Low', () => {
    const result = analyze('Reply immediately to confirm your interview slot.');
    expect(result.score).toBe(10);
    expect(result.band).toBe('Low');
  });
  it('scores a real message at 15 as Medium', () => {
    // sloppy phrasing (5) + urgency (10)
    const result = analyze('Kindly revert back and reply immediately to us.');
    expect(result.score).toBe(15);
    expect(result.band).toBe('Medium');
  });
  it('scores a real message at 35 as Medium (v1 test)', () => {
    const result = analyze('Pay an application fee and act now today');
    expect(result.rawScore).toBe(35);
    expect(result.band).toBe('Medium');
  });
  it('scores a real message at 40 as High', () => {
    // credentials (35) + sloppy phrasing (5)
    const result = analyze('Kindly revert back and send your OTP to us.');
    expect(result.score).toBe(40);
    expect(result.band).toBe('High');
  });
  it('scores "act now today" at 10, Low (v1 test)', () => {
    const result = analyze('act now today');
    expect(result.rawScore).toBe(10);
    expect(result.band).toBe('Low');
  });
});

describe('cap at 100', () => {
  const everything =
    'Pay an application fee and send your OTP and send your CNIC and guarantee selection and deposit to activate tasks and act now and earn PKR 150,000 per month easy remote tasks; contact only WhatsApp; kindly revert back; https://bit.ly/hec';

  it('caps the public score at 100 but keeps the raw total (v1 test)', () => {
    const result = analyze(everything);
    expect(result.score).toBe(100);
    expect(result.rawScore).toBeGreaterThan(100);
    expect(result.band).toBe('High');
  });
  it('leaves scores under 100 unchanged (v1 test)', () => {
    const result = analyze('Pay an application fee and send your OTP');
    expect(result.rawScore).toBe(60);
    expect(result.score).toBe(60);
    expect(result.band).toBe('High');
  });
  it('traces every point to a flag', () => {
    const result = analyze(everything);
    expect(result.flags.reduce((sum, f) => sum + f.weight, 0)).toBe(result.rawScore);
    for (const f of result.flags) expect(f.evidence.length).toBeGreaterThan(0);
  });
});
