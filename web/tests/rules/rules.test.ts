// One block per rule: messages that should trigger it and near misses that should not.
// All messages are fabricated.

import { describe, expect, it } from 'vitest';
import { RULES } from '../../src/rules/rules';
import { analyze } from '../../src/rules/score';
import type { RuleId } from '../../src/rules/types';

const ids = (text: string) => analyze(text).flags.map((flag) => flag.id);
const flag = (text: string, id: RuleId) => analyze(text).flags.find((f) => f.id === id);

describe('rule list', () => {
  it('has the 11 v1 rules in v1 order, then the v2 rule', () => {
    expect(RULES.map((rule) => rule.id)).toEqual([
      'fees',
      'credentials-otp',
      'identity-bank',
      'guaranteed-outcomes',
      'task-deposits',
      'urgency',
      'personal-email',
      'whatsapp-only',
      'implausible-pay',
      'sloppy-phrasing',
      'suspicious-url',
      'easy-money',
    ]);
  });

  it('returns { id, matched, evidence } from every rule', () => {
    for (const rule of RULES) {
      const result = rule.detect('An ordinary sentence about the weather.', { links: [] });
      expect(result).toEqual({ id: rule.id, matched: false, evidence: [] });
    }
  });
});

describe('fees', () => {
  it('flags a request to pay a fee', () => {
    expect(ids('Please pay the registration fee to confirm your seat.')).toEqual(['fees']);
  });
  it('flags a payment in rupees', () => {
    expect(ids('Kindly transfer PKR 3,000 to the account below.')).toContain('fees');
  });
  it('does not flag a statement that there is no fee', () => {
    expect(ids('There is no application fee for this scholarship.')).toEqual([]);
  });
});

describe('credentials-otp', () => {
  it('flags a request for an OTP', () => {
    expect(ids('Send the OTP you received to verify your account.')).toContain('credentials-otp');
  });
  it('flags a request for a password', () => {
    expect(ids('Please share your email password with our officer.')).toContain('credentials-otp');
  });
  it('does not flag a mention without a request', () => {
    expect(ids('We will never ask for your OTP.')).toEqual([]);
  });
});

describe('identity-bank', () => {
  it('flags a request for CNIC and bank details (v1 test)', () => {
    const result = analyze('Please send your CNIC and bank account number for verification.');
    expect(result.flags.map((f) => f.id)).toEqual(['identity-bank']);
    expect(result.rawScore).toBe(20);
    expect(flag('Please send your CNIC and bank account number for verification.', 'identity-bank')?.evidence.map((e) => e.text).join(' ')).toMatch(/CNIC|bank account/i);
  });
  it('flags a passport upload request', () => {
    expect(ids('Upload your passport copy on the portal.')).toContain('identity-bank');
  });
  // PDF §5: "CNIC, passport, identity, bank account, IBAN, or card information".
  it.each([
    ['IBAN', 'Please share your IBAN so we can send the stipend.'],
    ['card number', 'Enter your card number to reserve the seat.'],
    ['identity card', 'Submit a copy of your national identity card for the visa file.'],
  ])('flags a request for %s', (_name, text) => {
    expect(ids(text)).toContain('identity-bank');
  });
  it('does not flag bringing a passport in person', () => {
    expect(ids('Bring your original passport to the interview.')).toEqual([]);
  });
});

describe('guaranteed-outcomes', () => {
  it('flags a guaranteed visa', () => {
    expect(ids('We offer guaranteed visa processing for all applicants.')).toContain('guaranteed-outcomes');
  });
  it('flags "100% selection"', () => {
    expect(ids('Join our programme for 100% selection in the next intake.')).toContain('guaranteed-outcomes');
  });
  // PDF §5: "guaranteed selection, admission, employment, visa, placement, or income".
  it.each([
    ['selection', 'Your guaranteed selection is waiting for you.'],
    ['admission', 'We offer guaranteed admission to partner universities.'],
    ['employment', 'Get a guaranteed job in Canada after the course.'],
    ['placement', 'This programme comes with guaranteed placement abroad.'],
    ['income', 'Join our team for guaranteed income every week.'],
  ])('flags a guaranteed %s', (_name, text) => {
    expect(ids(text)).toContain('guaranteed-outcomes');
  });
  it('does not flag "admission is not guaranteed"', () => {
    expect(ids('Admission is not guaranteed and selection is merit based.')).toEqual([]);
  });
});

describe('task-deposits', () => {
  it('flags a wallet recharge before tasks', () => {
    expect(ids('Recharge your wallet with 5,000 to unlock the next tasks.')).toContain('task-deposits');
  });
  // PDF §5: "a deposit, recharge, activation payment, or wallet top-up before work/tasks".
  it.each([
    ['deposit', 'Deposit 3,000 first to start receiving tasks.'],
    ['activation payment', 'Pay the activation charge to open your task account.'],
    ['wallet top-up', 'Top-up your wallet before the next task batch.'],
  ])('flags a %s request', (_name, text) => {
    expect(ids(text)).toContain('task-deposits');
  });
  it('does not flag a withdrawal', () => {
    expect(ids('You can withdraw your earnings to your wallet at any time.')).toEqual([]);
  });
});

describe('urgency', () => {
  it('flags "reply immediately"', () => {
    expect(ids('Reply immediately to confirm your interview slot.')).toEqual(['urgency']);
  });
  it('flags "within 24 hours"', () => {
    expect(ids('Your offer will expire within 24 hours of this message.')).toContain('urgency');
  });
  // PDF §5: pressure phrases such as "pay today".
  it('flags "pay today"', () => {
    expect(ids('Pay today to keep your interview slot open.')).toContain('urgency');
  });
  it('does not flag a normal deadline', () => {
    expect(ids('Applications close on 15 March at 5 pm.')).toEqual([]);
  });
});

describe('personal-email', () => {
  it('flags a personal email provider and says it is not proof (v1 test)', () => {
    const text = 'Send your CV to student.help@gmail.com for this internship.';
    expect(ids(text)).toEqual(['personal-email']);
    expect(flag(text, 'personal-email')?.description).toMatch(/not proof/i);
    expect(flag(text, 'personal-email')?.evidence.map((e) => e.text).join(' ')).toMatch(/student\.help@gmail\.com/);
  });
  it('does not flag an institutional address', () => {
    expect(ids('Send your CV to careers@university.example for this internship.')).not.toContain('personal-email');
  });
  // Fixed v1 quirk: the rules used a shorter provider list than the website check.
  it('flags every provider the website check knows, e.g. aol.com', () => {
    expect(ids('Send your CV to visa.desk@aol.com for this internship.')).toContain('personal-email');
  });
});

describe('whatsapp-only', () => {
  it('flags "contact only WhatsApp" (v1 test)', () => {
    expect(ids('Apply now for this job; contact only WhatsApp.')).toContain('whatsapp-only');
  });
  it('flags "WhatsApp pe rabta" (v1 test)', () => {
    expect(ids('Scholarship contact: WhatsApp pe rabta.')).toContain('whatsapp-only');
  });
  it('flags an offer whose only contact is WhatsApp (fallback check)', () => {
    expect(ids('Hiring data entry staff, send a WhatsApp message to join.')).toContain('whatsapp-only');
  });
  it('does not flag a warning about WhatsApp (v1 test)', () => {
    expect(ids('Scammers may use WhatsApp.')).not.toContain('whatsapp-only');
  });
  it('does not flag WhatsApp next to a website (v1 test)', () => {
    expect(ids('Apply at https://usefp.org and WhatsApp us for questions.')).not.toContain('whatsapp-only');
  });
});

describe('implausible-pay', () => {
  it('flags 100,000 a month with no experience (v1 test, threshold edge)', () => {
    expect(ids('Earn PKR 100,000 per month with no experience')).toContain('implausible-pay');
  });
  it('flags 10,000 a day for clicking tasks (v1 test, threshold edge)', () => {
    expect(ids('Earn PKR 10,000 per day by clicking simple tasks')).toContain('implausible-pay');
  });
  it('flags "earn a lakh" (v1 test)', () => {
    expect(ids('Get rich quick: earn a lakh')).toContain('implausible-pay');
  });
  it('does not flag pay just under the monthly threshold', () => {
    expect(ids('Earn PKR 99,999 per month with no experience')).not.toContain('implausible-pay');
  });
  it('does not flag high pay without low-effort wording (v1 test)', () => {
    expect(ids('The annual budget is PKR 100,000 per month for a laboratory')).not.toContain('implausible-pay');
  });
});

describe('sloppy-phrasing', () => {
  it('flags stock phrases and gives evidence for each (v1 test)', () => {
    const text = 'You have been select. Kindly revert back with your documents.';
    const result = analyze(text);
    expect(result.flags.map((f) => f.id)).toEqual(['sloppy-phrasing']);
    expect(result.rawScore).toBe(5);
    expect(flag(text, 'sloppy-phrasing')?.title).toBe('Poor grammar or stock scam phrasing');
    expect(flag(text, 'sloppy-phrasing')?.evidence.length).toBeGreaterThanOrEqual(2);
  });
  it('flags a listed misspelling (v1 test)', () => {
    expect(ids('Your are selected for this oppurtunity.')).toContain('sloppy-phrasing');
  });
  it('does not flag the correct spelling (v1 test)', () => {
    expect(ids('You are selected for this opportunity.')).not.toContain('sloppy-phrasing');
  });
});

describe('suspicious-url', () => {
  const reasons = (text: string) => flag(text, 'suspicious-url')?.evidence.map((e) => e.text).join(' ') ?? '';

  // Fixed v1 quirk: the rules used a shorter shortener list than the website check.
  it('flags every shortener the website check knows, e.g. cutt.ly', () => {
    expect(reasons('Apply here: https://cutt.ly/apply-now')).toMatch(/URL shortener/);
  });
  it('flags a URL shortener', () => {
    expect(reasons('Apply here: https://bit.ly/apply-now')).toMatch(/URL shortener/);
  });
  it('flags an IP host', () => {
    expect(reasons('Pay at http://192.0.2.10/pay')).toMatch(/IP-literal host/);
  });
  it('flags a punycode host', () => {
    expect(reasons('Visit https://xn--hec-5qa.example now')).toMatch(/punycode host/);
  });
  it('flags credentials in a URL', () => {
    expect(reasons('Log in at https://user@portal.example/login')).toMatch(/credentials embedded/);
  });
  it('flags an institution name in an unrelated host', () => {
    expect(reasons('Apply at https://hec.gov.pk.scholarship-award.example')).toMatch(/HEC name in an unrelated hostname/);
  });
  it('flags all five kinds together (v1 test)', () => {
    const result = analyze(
      'https://hec.gov.pk.evil.com/apply https://credentials@hec.gov.pk/login http://192.0.2.10/pay https://xn--hec-5qa.example https://bit.ly/scam',
    );
    expect(result.links).toHaveLength(5);
    expect(result.flags.find((f) => f.id === 'suspicious-url')?.evidence.length).toBeGreaterThanOrEqual(4);
  });
  it('does not flag an exact official domain', () => {
    expect(ids('Read the call at https://hec.gov.pk/site/scholarships before applying.')).toEqual([]);
  });
});
