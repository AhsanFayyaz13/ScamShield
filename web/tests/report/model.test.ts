import { describe, expect, it } from 'vitest';
import { EXAMPLES } from '../../src/report/examples';
import { buildMeter, buildReport, splitEvidence } from '../../src/report/model';

describe('buildReport', () => {
  it('carries the band, its wording and the score', () => {
    const report = buildReport(EXAMPLES[0]!.text);
    expect(report.band).toBe('High');
    expect(report.title).toBe('High risk indicators');
    expect(report.score).toBe(report.rawScore);
    expect(report.capped).toBe(false);
    expect(report.rulesTotal).toBe(11);
    expect(report.rulesMatched).toBe(report.flags.length);
  });

  it('labels the built-in examples as demos and other text as not', () => {
    expect(buildReport(EXAMPLES[0]!.text).exampleType).toBe('scam');
    expect(buildReport(EXAMPLES[3]!.text).exampleType).toBe('legitimate-looking');
    expect(buildReport('A message the user pasted themselves, nothing more.').exampleType).toBeNull();
  });

  it('gives demo examples a visible tag', () => {
    expect(buildReport(EXAMPLES[0]!.text).exampleLabel).toBe('Demo: scam example');
    expect(buildReport('A message the user pasted themselves, nothing more.').exampleLabel).toBeNull();
  });

  it('announces the result in one sentence for screen readers', () => {
    expect(buildReport('Send the OTP you received to verify your account.').announcement).toBe(
      'Report ready. Medium risk indicators: score 35 out of 100, 1 rule matched.',
    );
  });

  it('always includes the disclaimer', () => {
    expect(buildReport('Anything at all to check here, long enough.').disclaimer).toMatch(/risk indicators, not proof/);
  });

  it('shows the limited-context warning only for short or link-only input', () => {
    expect(buildReport('hello').limitedContextWarning).toMatch(/Limited context/);
    expect(buildReport('https://usefp.org').limitedContextWarning).toMatch(/Limited context/);
    expect(buildReport('This is a longer message with enough context to review.').limitedContextWarning).toBeNull();
  });

  it('shows the "no flags" note only when nothing matched', () => {
    expect(buildReport('This is an ordinary message about a seminar next week.').noFlags).not.toBeNull();
    expect(buildReport(EXAMPLES[0]!.text).noFlags).toBeNull();
  });

  it('marks the capped score', () => {
    const report = buildReport(
      'Pay an application fee and send your OTP and send your CNIC and guarantee selection and deposit to activate tasks and act now; contact only WhatsApp; https://bit.ly/hec',
    );
    expect(report.capped).toBe(true);
    expect(report.score).toBe(100);
    expect(report.rawScore).toBeGreaterThan(100);
  });
});

describe('score breakdown', () => {
  it('lists all 11 rules, matched or not, and adds up to the raw score', () => {
    const report = buildReport(EXAMPLES[1]!.text);
    expect(report.breakdown).toHaveLength(11);
    expect(report.breakdown.reduce((sum, row) => sum + row.points, 0)).toBe(report.rawScore);
    for (const row of report.breakdown) expect(row.points).toBe(row.matched ? row.weight : 0);
  });
  it('shows zero points for every rule when nothing matched', () => {
    const report = buildReport('This is an ordinary message about a seminar next week.');
    expect(report.breakdown.every((row) => !row.matched && row.points === 0)).toBe(true);
  });
});

describe('flags', () => {
  it('splits each piece of evidence around the matched words', () => {
    const flag = buildReport('Dear student, please send the OTP you received to our officer.').flags[0];
    expect(flag?.evidence[0]?.match).toBe('send the OTP');
    expect(flag?.evidence[0]?.before).toBe('Dear student, please ');
  });
  it('shows at most three pieces of evidence and counts the rest', () => {
    const flag = buildReport('Reply today. Last chance. Limited seats. Urgent response needed.').flags.find((f) => f.id === 'urgency');
    expect(flag?.evidence).toHaveLength(3);
    expect(flag?.moreEvidence).toBe(1);
  });
  it('grades strength by weight', () => {
    const report = buildReport('Send your OTP now. Kindly revert back. Earn a lakh with easy tasks.');
    const strength = Object.fromEntries(report.flags.map((f) => [f.id, f.strength]));
    expect(strength['credentials-otp']).toBe('strong'); // 35
    expect(strength['implausible-pay']).toBe('moderate'); // 15
    expect(strength['sloppy-phrasing']).toBe('minor'); // 5
  });
});

describe('splitEvidence', () => {
  it('splits at the match positions', () => {
    expect(splitEvidence({ text: 'abc MATCH xyz', matchStart: 4, matchEnd: 9 })).toEqual({
      before: 'abc ',
      match: 'MATCH',
      after: ' xyz',
    });
  });
});

describe('website and email check', () => {
  it('checks every link and email address against the official directory', () => {
    const report = buildReport(
      'Apply at https://scholarships.hec.gov.pk/apply or https://hec.gov.pk.scholarship-award.com and email visa.desk@gmail.com today.',
    );
    expect(report.websiteChecks.map((s) => [s.hostname, s.status])).toEqual([
      ['scholarships.hec.gov.pk', 'official'],
      ['hec.gov.pk.scholarship-award.com', 'lookalike'],
      ['gmail.com', 'unknown'],
    ]);
  });
  it('shows the complete hostname of an accepted subdomain (PDF §6)', () => {
    const site = buildReport('See https://scholarships.hec.gov.pk/apply for details.').websiteChecks[0];
    expect(site?.hostname).toBe('scholarships.hec.gov.pk');
    expect(site?.statusLabel).toBe('Exact match: Higher Education Commission (HEC)');
  });
  it('marks a personal email domain', () => {
    const site = buildReport('Send documents to visa.desk@gmail.com quickly.').websiteChecks[0];
    expect(site?.fromEmail).toBe(true);
    expect(site?.signals.map((s) => s.text).join(' ')).toMatch(/free personal email service/);
  });
  it('never lowers the score for an official link', () => {
    const plain = buildReport('Pay the registration fee now to keep your place.');
    const withOfficial = buildReport('Pay the registration fee now to keep your place. https://hec.gov.pk');
    expect(withOfficial.websiteChecks[0]?.status).toBe('official');
    expect(withOfficial.score).toBe(plain.score);
  });
  it('is empty when there are no links or emails', () => {
    expect(buildReport('This is an ordinary message about a seminar next week.').websiteChecks).toEqual([]);
  });
  it('checks at most eight addresses', () => {
    const many = Array.from({ length: 10 }, (_, i) => `https://site${i}.example`).join(' ');
    expect(buildReport(many).websiteChecks).toHaveLength(8);
  });
});

describe('meter', () => {
  it('has zones matching the bands and filling the whole width', () => {
    const meter = buildMeter(50, 'High');
    expect(meter.zones.map((z) => z.label)).toEqual(['Low 0–14', 'Medium 15–39', 'High 40–100']);
    expect(meter.zones.reduce((sum, z) => sum + z.widthPercent, 0)).toBe(100);
  });
  it('keeps the marker visible at both ends', () => {
    expect(buildMeter(0, 'Low').markerPercent).toBe(1.5);
    expect(buildMeter(100, 'High').markerPercent).toBe(98.5);
    expect(buildMeter(40, 'High').markerPercent).toBe(40);
  });
  it('describes itself in words for screen readers', () => {
    expect(buildMeter(40, 'High').label).toBe('Score 40 out of 100: High risk indicators');
  });
});

describe('wording', () => {
  // CLAUDE.md: UI text never says "safe" or "confirmed scam".
  it('never says "safe" or "confirmed scam" for any band', () => {
    const texts = [
      ...EXAMPLES.map((e) => e.text),
      'This is an ordinary message about a seminar next week.',
      'Kindly revert back and reply immediately to us.',
      'hello',
    ];
    for (const text of texts) {
      const all = JSON.stringify(buildReport(text));
      expect(all, text).not.toMatch(/\bsafe\b|\bsafely\b|confirmed scam/i);
    }
  });
});
