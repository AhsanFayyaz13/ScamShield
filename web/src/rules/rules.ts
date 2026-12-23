// The 11 v1 rules. Each returns { id, matched, evidence }. Weights are not here:
// they come from weights.v1.json, so phase 3 can swap in learned weights.

import { EMAIL_PATTERN, INSTITUTION_BRANDS, hasEmailAddress } from '../domain/links';
import { PERSONAL_EMAIL_DOMAINS, URL_SHORTENERS } from '../domain/lists';
import { normalise } from './normalise';
import { collectMatches, localClause, snippet, uniqueEvidence } from './safeguards';
import type { Evidence, PatternRuleId, Rule, RuleContext, RuleId, RuleResult } from './types';

function result(id: RuleId, evidence: Evidence[]): RuleResult {
  return { id, matched: evidence.length > 0, evidence };
}

/** A rule that is just "does any pattern match, after safeguards". */
function phraseRule(id: PatternRuleId, title: string, description: string): Rule {
  return {
    id,
    title,
    description,
    detect: (text) => result(id, collectMatches(text, id)),
  };
}

/** Turns "150,000" plus an optional "lakh"/"crore" into a number of rupees. */
function amountValue(numberText: string, unitText: string | undefined): number {
  const value = Number(numberText.replace(/,/g, ''));
  if (!Number.isFinite(value)) return 0;
  const unit = (unitText ?? '').toLowerCase();
  if (unit.startsWith('lakh')) return value * 100_000;
  if (unit.startsWith('crore')) return value * 10_000_000;
  return value;
}

/** v1's fixed thresholds: at least 100,000 a month or 10,000 a day. */
const MONTHLY_PAY_THRESHOLD = 100_000;
const DAILY_PAY_THRESHOLD = 10_000;

function implausiblePayEvidence(text: string): Evidence[] {
  const evidence: Evidence[] = [];
  const amountPattern =
    /(?:\b(?:pkr|rs\.?|rupees?)\s*)?(\d[\d,]*(?:\.\d+)?)\s*(lakh(?:s)?|crore(?:s)?|pk?r|rs\.?|rupees?)?\s*(?:per\s+|\/\s*|a\s+)?(month|mo(?:nth)?|day|week)\b/gi;
  for (const match of text.matchAll(amountPattern)) {
    const index = match.index ?? 0;
    const amount = amountValue(match[1] ?? '', match[2]);
    const period = (match[3] ?? '').toLowerCase();
    // Look for low-effort wording in the same clause and the 100 characters after.
    const nearby = localClause(text, index, match[0].length + 1);
    const tail = text.slice(index, Math.min(text.length, index + match[0].length + 100));
    const lowEffort =
      /\b(?:no\s+experience|no\s+skills?|easy|simple|just\s+\d+\s+hours?|part[- ]?time|work\s+from\s+home|remote\s+tasks?|click|like|watch|data\s+entry)\b/i.test(
        `${nearby} ${tail}`,
      );
    const highEnough =
      ((period.startsWith('month') || period === 'mo') && amount >= MONTHLY_PAY_THRESHOLD) ||
      (period === 'day' && amount >= DAILY_PAY_THRESHOLD);
    if (highEnough && lowEffort) evidence.push(snippet(text, index, match[0].length));
  }
  // Earnings phrases that are implausible whatever the number.
  const absurd =
    /\b(?:earn|make|get)\b[^.!?;\n]{0,70}\b(?:a\s+)?(?:lakh|crore|millionaire|rich\s+quick|unlimited\s+income|six[- ]figure|guaranteed\s+income)\b/gi;
  for (const match of text.matchAll(absurd)) {
    evidence.push(snippet(text, match.index ?? 0, match[0].length));
  }
  return uniqueEvidence([...evidence, ...localPayEvidence(text)]);
}

// The same thresholds for Roman Urdu and Urdu: "ghar baithay mahana 2 lakh".
const LOCAL_AMOUNT = String.raw`(\d[\d,]*(?:\.\d+)?) ?(lakh|hazar|لاکھ|ہزار)?`;
const LOCAL_PERIOD = 'mahana|rozana|ماہانہ|روزانہ';
const LOCAL_UNITS: Readonly<Record<string, number>> = { lakh: 100_000, 'لاکھ': 100_000, hazar: 1_000, 'ہزار': 1_000 };
const LOCAL_LOW_EFFORT =
  /ghar baithay|asaan|part ?time|baghair (?:kisi )?tajurba|tajurba (?:ki zaroorat )?nahi|like|click|گھر بیٹھے|آسان|بغیر (?:کسی )?تجربہ|تجربے? کی ضرورت نہیں/;

function localPayEvidence(text: string): Evidence[] {
  const local = normalise(text);
  if (!LOCAL_LOW_EFFORT.test(local.text)) return [];
  const evidence: Evidence[] = [];
  // Period before the amount ("mahana 2 lakh") or after it ("2 lakh mahana").
  const orders = [
    { pattern: `(${LOCAL_PERIOD}) ?(?:rs\\.? |pkr )?${LOCAL_AMOUNT}`, period: 1, amount: 2, unit: 3 },
    { pattern: `${LOCAL_AMOUNT} ?(?:rupay |روپے )?(${LOCAL_PERIOD})`, period: 3, amount: 1, unit: 2 },
  ];
  for (const order of orders) {
    for (const match of local.text.matchAll(new RegExp(order.pattern, 'g'))) {
      const value = Number(match[order.amount]!.replace(/,/g, '')) * (LOCAL_UNITS[match[order.unit] ?? ''] ?? 1);
      const daily = /rozana|روزانہ/.test(match[order.period]!);
      if (value < (daily ? DAILY_PAY_THRESHOLD : MONTHLY_PAY_THRESHOLD)) continue;
      const { start, end } = local.toOriginal(match.index, match.index + match[0].length);
      evidence.push(snippet(text, start, end - start));
    }
  }
  return evidence;
}

function personalEmailEvidence(text: string): Evidence[] {
  const evidence: Evidence[] = [];
  for (const match of text.matchAll(EMAIL_PATTERN)) {
    const domain = (match[1] ?? '').toLowerCase();
    if (PERSONAL_EMAIL_DOMAINS.has(domain)) {
      evidence.push(snippet(text, match.index ?? 0, match[0].length));
    }
  }
  return uniqueEvidence(evidence);
}

function whatsappEvidence(text: string, context: RuleContext): Evidence[] {
  const explicit = collectMatches(text, 'whatsapp-only');
  if (explicit.length) return explicit;

  // Fallback: an offer that mentions WhatsApp and gives no link or email.
  // Educational text ("scammers use WhatsApp") is skipped unless it also asks for action.
  const educational = /\b(?:scammers?|scam|scams|guide|discuss(?:es|ing)?|discussion|warning|myth|myths|safety|privacy)\b/i.test(text);
  const action = /\b(?:apply|pay|send|contact|message|deposit|selected|hiring|join|offer|bhejein|rabta|jama)\b|بھیج|رابطہ|جمع/i.test(text);
  const solicitation =
    /\b(?:apply|scholarship|job|hiring|internship|offer|selected|task|work|earn|fee|pay|admission|nokri|naukri|mulazmat|wazifa|kaam)\b|نوکری|ملازمت|وظیفہ|اسکالرشپ|داخلہ|کمائی/i.test(text);
  const mention = /\bwhatsapp\b|واٹس ?ایپ/i.exec(text);
  if (
    mention &&
    solicitation &&
    (!educational || action) &&
    context.links.length === 0 &&
    !hasEmailAddress(text)
  ) {
    return [snippet(text, mention.index, mention[0].length)];
  }
  return [];
}

function suspiciousLinkEvidence(context: RuleContext): Evidence[] {
  const evidence: Evidence[] = [];
  for (const link of context.links) {
    const host = link.hostname;
    const reasons: string[] = [];
    if (link.username) reasons.push('credentials embedded in URL');
    if (/^(?:\d{1,3}\.){3}\d{1,3}$/.test(host)) reasons.push('IP-literal host');
    if (host.includes('xn--')) reasons.push('punycode host');
    if (URL_SHORTENERS.has(host.replace(/^www\./, ''))) reasons.push('URL shortener');
    // An official domain is never flagged for containing its own name,
    // but it is also never used to lower the score.
    for (const [brand, tokens] of INSTITUTION_BRANDS) {
      if (tokens.some((token) => host.includes(token)) && !link.knownOfficial) {
        reasons.push(`${brand} name in an unrelated hostname`);
        break;
      }
    }
    // The link itself is the highlighted part; the reasons follow it.
    if (reasons.length) {
      evidence.push({
        text: `${link.raw}: ${reasons.join('; ')}`,
        matchStart: 0,
        matchEnd: link.raw.length,
      });
    }
  }
  return evidence;
}

/** In v1's order (then rules added in v2), which is also the order flags appear in the report. */
export const RULES: readonly Rule[] = [
  phraseRule(
    'fees',
    'Upfront or application fee request',
    'Requests payment of an application, registration, processing, or other upfront fee.',
  ),
  phraseRule(
    'credentials-otp',
    'Credential or OTP request',
    'Requests an OTP, password, PIN, passcode, or login credential.',
  ),
  phraseRule(
    'identity-bank',
    'Identity or bank-detail request',
    'Requests CNIC, passport, identity, bank-account, IBAN, or card details.',
  ),
  phraseRule(
    'guaranteed-outcomes',
    'Guaranteed outcome claim',
    'Claims guaranteed selection, admission, employment, visa, placement, or income.',
  ),
  phraseRule(
    'task-deposits',
    'Task or activation deposit request',
    'Requests a deposit, recharge, activation payment, or wallet top-up before tasks or work.',
  ),
  phraseRule(
    'urgency',
    'Urgency pressure',
    'Uses a fixed deadline or pressure phrase to push immediate action.',
  ),
  {
    id: 'personal-email',
    title: 'Personal email contact',
    description: 'Uses a major personal email provider. This is a warning, not proof of a scam.',
    detect: (text) => result('personal-email', personalEmailEvidence(text)),
  },
  {
    id: 'whatsapp-only',
    title: 'WhatsApp-only contact',
    description: 'Makes WhatsApp the only visible contact channel for a solicitation.',
    detect: (text, context) => result('whatsapp-only', whatsappEvidence(text, context)),
  },
  {
    id: 'implausible-pay',
    title: 'Implausible pay for low-effort work',
    description:
      'Matches a fixed high-pay threshold with low-effort or no-experience wording, or an absurd earnings phrase.',
    detect: (text) => result('implausible-pay', implausiblePayEvidence(text)),
  },
  phraseRule(
    'sloppy-phrasing',
    'Poor grammar or stock scam phrasing',
    "Matches a fixed list of malformed phrases and misspellings common in copied scam messages; it does not grade anyone's English.",
  ),
  {
    id: 'suspicious-url',
    title: 'Suspicious URL pattern',
    description:
      'Flags lookalike institution names, embedded credentials, IP hosts, punycode, or URL shorteners. A URL indicator is not proof.',
    detect: (_text, context) => result('suspicious-url', suspiciousLinkEvidence(context)),
  },
  phraseRule(
    'easy-money',
    'Easy-money link or chain forward',
    'Says an app or link gave someone free money, or asks you to share it to claim a reward. Such links often lead to pages full of adverts and pay nothing.',
  ),
];
