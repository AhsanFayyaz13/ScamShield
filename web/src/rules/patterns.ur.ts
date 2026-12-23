// Urdu-script patterns. They run on normalised text (see normalise.ts).
// JavaScript's \b only understands English letters, so these patterns do not use it.
// Written from common phrasing, NOT from the labelled dataset.

import { foldUrdu } from './normalise';
import type { PatternSet } from './types';

const GAP = String.raw`[^.!?;\n۔؟]{0,40}?`;

// Folded the same way as the message, so different keyboards still match.
const urdu = (source: string) => new RegExp(foldUrdu(source), 'g');

function eitherOrder(a: string, b: string): RegExp[] {
  return [urdu(`(?:${a})${GAP}(?:${b})`), urdu(`(?:${b})${GAP}(?:${a})`)];
}

const SEND = 'جمع|بھیج|ادا کر|ٹرانسفر';
const MONEY = String.raw`فیس|چارجز|رقم|پیسے|\d[\d,]* ?روپے`;
const CODE = 'او ٹی پی|otp|پاس ورڈ|پاسورڈ|پن کوڈ|کوڈ';
const GIVE = 'بتا|بھیج|شیئر|دیں|دے دیں';
const IDENTITY = 'شناختی کارڈ|سی این آئی سی|cnic|پاسپورٹ|بینک اکاؤنٹ|بینک کی تفصیل|اکاؤنٹ نمبر';
const OUTCOME = 'ویزا|ملازمت|نوکری|داخلہ|سلیکشن|وظیفہ|اسکالرشپ';

const CASH = String.raw`پیسے|روپے|بیلنس`;
const FROM_APP = '(?:ایپ|ویب سائٹ|لنک) سے';
const RECEIVED = 'کمائے|کمایا|ملے|ملا|آئے|آ گئے';

export const UR_PATTERNS: PatternSet = {
  fees: eitherOrder(MONEY, SEND),
  'credentials-otp': eitherOrder(CODE, GIVE),
  'identity-bank': eitherOrder(IDENTITY, `${GIVE}|جمع|اپ لوڈ|درکار`),
  'guaranteed-outcomes': [
    urdu(`(?:پکا|پکی|یقینی|گارنٹیڈ) (?:${OUTCOME})`),
    urdu(`(?:${OUTCOME}) (?:پکا|پکی|یقینی|کی گارنٹی|گارنٹیڈ)`),
    urdu(String.raw`100 ?% ?(?:پکا|ویزا|گارنٹی|سلیکشن)`),
  ],
  'task-deposits': eitherOrder('ڈپازٹ|ریچارج|ایکٹیویشن|سکیورٹی', 'جمع|کریں|کروائیں|بھیج'),
  urgency: [urdu('آج ہی|صرف آج|فورا|فوری طور پر|جلدی کریں|آخری موقع|آخری تاریخ آج|محدود نشستیں')],
  'whatsapp-only': [urdu('صرف واٹس ?ایپ'), urdu('واٹس ?ایپ (?:پر|پہ) (?:ہی )?رابطہ')],
  'sloppy-phrasing': [],
  'easy-money': [
    ...[
      [CASH, FROM_APP, RECEIVED],
      [FROM_APP, CASH, RECEIVED],
      [CASH, RECEIVED, FROM_APP],
    ].map((parts) => urdu(parts.map((part) => `(?:${part})`).join(GAP))),
    urdu('مفت (?:پیسے|بیلنس|ریچارج|لوڈ)'),
    urdu(String.raw`\d+ (?:گروپ|گروپس|دوستوں|لوگوں) (?:کو|میں) (?:شیئر|فارورڈ|بھیج)`),
  ],
};
