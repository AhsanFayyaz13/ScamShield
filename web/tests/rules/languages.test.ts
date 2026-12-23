// Roman Urdu and Urdu matching. All messages are fabricated.

import { describe, expect, it } from 'vitest';
import { normalise } from '../../src/rules/normalise';
import { analyze } from '../../src/rules/score';

const ids = (text: string) => analyze(text).flags.map((flag) => flag.id);

describe('normalise', () => {
  it('maps spelling variants to one spelling', () => {
    expect(normalise('Fess jma krwain, koi masla nhi').text).toBe('fees jama karwayein, koi masla nahi');
  });
  it('collapses three or more repeated letters but keeps doubles', () => {
    expect(normalise('jaldiiii fees').text).toBe('jaldi fees');
  });
  it('treats Arabic-keyboard letters as Urdu letters', () => {
    expect(normalise('فيس').text).toBe('فیس');
  });
  it('maps a match back to the original words', () => {
    const original = 'Ap fess jmaaaa krwain';
    const local = normalise(original);
    const at = local.text.indexOf('fees jama');
    const { start, end } = local.toOriginal(at, at + 'fees jama'.length);
    expect(original.slice(start, end)).toBe('fess jmaaaa');
  });
});

describe.each([
  ['fees', 'Registration fee jama karwayein apni seat ke liye'],
  ['fees', 'Fees bhej dein phir form milega'],
  ['fees', 'داخلے کے لیے فیس جمع کروائیں'],
  ['credentials-otp', 'Jo code aya hai wo bata dein'],
  ['credentials-otp', 'اپنا او ٹی پی ہمیں بھیجیں'],
  ['identity-bank', 'Apna CNIC aur account number send karein'],
  ['identity-bank', 'اپنا شناختی کارڈ بھیج دیں'],
  ['guaranteed-outcomes', 'Humari taraf se pakka visa milega'],
  ['guaranteed-outcomes', '100% selection, koi test nahi'],
  ['guaranteed-outcomes', 'پکا ویزا لگوائیں'],
  ['task-deposits', 'Task shuru karne se pehle 2000 deposit karein'],
  ['urgency', 'Aaj hi apply krain'],
  ['urgency', 'Sirf aaj ka moqa'],
  ['urgency', 'آج ہی درخواست دیں'],
  ['whatsapp-only', 'Sirf WhatsApp pe msg karein'],
  ['implausible-pay', 'Ghar baithay mahana 2 lakh kamayein'],
  ['implausible-pay', 'گھر بیٹھے روزانہ 10,000 روپے کمائیں'],
] as const)('%s', (rule, text) => {
  it(`matches "${text}"`, () => {
    expect(ids(text)).toContain(rule);
  });
});

describe('advice is not a request', () => {
  it.each([
    'Apna OTP kisi ko na batayein',
    'OTP share mat karein',
    'Kisi ko fees jama na karwayein',
    'Is scholarship ki koi fees nahi hai, kuch bhi jama nahi karna',
    'اپنا او ٹی پی کسی کو نہ بتائیں',
    'کوئی فیس جمع نہ کروائیں',
    'Khabardar: "pakka visa" wale fraud hain',
  ])('does not flag "%s"', (text) => {
    expect(ids(text)).toEqual([]);
  });

  it('still flags a request followed by a threat', () => {
    expect(ids('Fees bhej dein warna seat nahi milegi')).toContain('fees');
  });

  it('does not treat an ordinary message as a scam', () => {
    expect(ids('Kal university mein class nahi hogi, assignment Monday tak jama karwana hai')).toEqual([]);
  });
});

describe('evidence', () => {
  it('highlights the words the user actually typed', () => {
    const [flag] = analyze('Meherbani karke fess jma krwain').flags;
    const [evidence] = flag!.evidence;
    expect(evidence!.text.slice(evidence!.matchStart, evidence!.matchEnd)).toBe('fess jma');
  });
});

describe('easy-money', () => {
  it.each([
    'I just received Rs 5,000 from this app. You try it too!',
    'This website gave me real money, open it',
    'Share with 10 groups to claim your reward',
    'Get free recharge here',
    'Maine is app se 5000 rupay kamaye, aap bhi try karein',
    'Mujhe 500 rupay mile hain is link se',
    '10 groups mein share karein',
    'مجھے اس ایپ سے 500 روپے ملے',
    'مفت بیلنس حاصل کریں',
  ])('matches "%s"', (text) => {
    expect(ids(text)).toContain('easy-money');
  });

  it.each([
    'I got the admission form from this website',
    'University ki website se admission form mila',
    'Never trust a link offering free money',
    'Khabardar: free balance wale link fraud hain',
    'Please share the notes with your group',
  ])('does not match "%s"', (text) => {
    expect(ids(text)).not.toContain('easy-money');
  });

  it('rates the typical forward Medium, and higher with a disguised link', () => {
    const forward = 'I got money from this app, you try it too';
    expect(analyze(forward).band).toBe('Medium');
    expect(analyze(`${forward} https://bit.ly/example`).band).toBe('High');
  });
});
