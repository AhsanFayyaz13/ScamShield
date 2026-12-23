// Roman Urdu patterns. They run on normalised text (see normalise.ts), so only
// the canonical spelling of each word is written here.
// Written from common phrasing, NOT from the labelled dataset: once the test set
// is frozen, improve these using training messages only.

import type { PatternSet } from './types';

// Up to 40 characters inside the same sentence.
const GAP = String.raw`[^.!?;\n۔؟]{0,40}?`;

/** "A ... B" and "B ... A", because Roman Urdu word order is flexible. */
function eitherOrder(a: string, b: string): RegExp[] {
  return [
    new RegExp(String.raw`\b(?:${a})\b${GAP}\b(?:${b})\b`, 'g'),
    new RegExp(String.raw`\b(?:${b})\b${GAP}\b(?:${a})\b`, 'g'),
  ];
}

// An English verb only counts with a Roman Urdu helper ("send kar dein"). A bare
// "send" belongs to the English patterns, which have their own safeguards.
const MIXED = '(?:send|share|forward|transfer|upload) (?:kar |kr )?(?:karein|karwayein|dein)';
const SEND = `jama|bhej|bhejein|bhejdein|ada|${MIXED}`;
const MONEY = String.raw`fees?|charges|raqam|paise|\d[\d,]* ?(?:rupay|rupees|rs|pkr)|(?:rs|pkr)\.? ?\d[\d,]*`;
const CODE = String.raw`otp|password|passcode|pin|code`;
const GIVE = `batayein|bata|bhej|bhejein|dein|${MIXED}`;
const IDENTITY = 'cnic|nicop|shanakhti card|id card|passport|bank details?|account number|iban|atm card|card number';
const OUTCOME = 'visa|job|selection|admission|scholarship|wazifa|nokri|naukri';

// Money received "from this app". A money word is required, so that
// "website se form mila" (got a form from the website) does not match.
const CASH = String.raw`paise|rupay|rupees|balance|(?:rs|pkr)\.? ?\d[\d,]*|\d{3,}`;
const FROM_APP = '(?:app|application|website|site|link) (?:se|say|sy)';
const RECEIVED = 'kamaye|kamaya|kamae|mile|milay|mila|mil (?:gaye|gaya)|aa (?:gaye|gaya)|aaye|aye|nikale';

export const ROMAN_UR_PATTERNS: PatternSet = {
  fees: eitherOrder(MONEY, SEND),
  'credentials-otp': eitherOrder(CODE, GIVE),
  'identity-bank': eitherOrder(IDENTITY, `${GIVE}|jama|chahiye`),
  'guaranteed-outcomes': [
    new RegExp(String.raw`\bpakka (?:${OUTCOME})\b`, 'g'),
    new RegExp(String.raw`\b(?:${OUTCOME}) (?:pakka|ki guarantee)\b`, 'g'),
    /\b100 ?% pakka\b/g,
  ],
  'task-deposits': eitherOrder('deposit|recharge|activation|top ?up|security', 'jama|karein|karwayein|bhejein'),
  urgency: [
    /\b(?:aaj hi|sirf aaj|aaj raat tak|foran|jaldi karein|akhri (?:moqa|mauqa|din|tareekh)|mehdood seats?|seats? mehdood)\b/g,
    /\babhi (?:apply|pay|bhej|bhejein|jama|call|rabta|register)\b/g,
  ],
  'whatsapp-only': [/\bsirf whatsapp\b/g, /\bwhatsapp (?:pe|par|per) (?:hi )?(?:rabta|message|msg)\b/g],
  'easy-money': [
    ...[
      [CASH, FROM_APP, RECEIVED],
      [FROM_APP, CASH, RECEIVED],
      [CASH, RECEIVED, FROM_APP],
    ].map((parts) => new RegExp(parts.map((part) => String.raw`\b(?:${part})\b`).join(GAP), 'g')),
    /\bfree (?:paise|balance|recharge|load)\b/g,
    /\b\d+ (?:groups?|doston|logon|dosto) (?:ko|mein|me) (?:share|forward|send|bhej|bhejein)\b/g,
  ],
  // No fixed list: Roman Urdu has no standard spelling to get wrong.
  'sloppy-phrasing': [],
};
