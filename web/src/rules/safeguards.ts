// Safeguards that stop a phrase match from counting when the context says otherwise.
// Ported from v1 rules.js. "One count per rule" lives in score.ts, which adds each
// matched rule's weight once however much evidence it has.

import { normalise } from './normalise';
import { EN_PATTERNS } from './patterns.en';
import { ROMAN_UR_PATTERNS } from './patterns.roman_ur';
import { UR_PATTERNS } from './patterns.ur';
import type { Evidence, PatternRuleId, RuleId } from './types';

const collapse = (s: string) => s.replace(/\s+/g, ' ');

/**
 * The matched text plus a little context on each side, for the report.
 * The three parts are tidied separately so the match position stays exact.
 */
export function snippet(text: string, index: number, length: number): Evidence {
  const left = Math.max(0, index - 22);
  const right = Math.min(text.length, index + length + 42);
  const before = collapse(text.slice(left, index)).trimStart();
  const match = collapse(text.slice(index, index + length));
  const after = collapse(text.slice(index + length, right)).trimEnd();
  return {
    text: before + match + after,
    matchStart: before.length,
    matchEnd: before.length + match.length,
  };
}

/** Drops evidence with the same text, keeping the first. */
export function uniqueEvidence(evidence: Evidence[]): Evidence[] {
  const seen = new Set<string>();
  return evidence.filter((item) => {
    if (seen.has(item.text)) return false;
    seen.add(item.text);
    return true;
  });
}

/**
 * The text from the start of the match's clause up to the end of the match.
 * A clause starts after punctuation or a contrast word such as "but", so
 * "No fee, but pay the deposit" keeps the two parts separate.
 * A colon also starts a clause, so "Not a scam: guaranteed visa" is not read as
 * negating the guarantee. Colons in "https://" and times like "5:30" do not count.
 */
export function localClause(text: string, index: number, length: number): string {
  const before = text.slice(0, index);
  const boundaries = [...before.matchAll(/[.!?;,\n۔،؟]|:(?!\/\/|\d)|\b(?:but|however|although|except)\b/gi)];
  const last = boundaries.at(-1);
  const start = last ? (last.index ?? 0) + last[0].length : 0;
  return text.slice(start, index + length);
}

/**
 * Negation: "Never share your OTP" is advice, not an OTP request.
 * Only the request-style rules have negation forms, as in v1.
 */
export function isNegated(text: string, index: number, length: number, ruleId: RuleId): boolean {
  const clause = localClause(text, index, length);
  switch (ruleId) {
    case 'fees':
    case 'task-deposits':
      return (
        /\b(?:no|without|never|not)\b[^.!?;,\n]{0,50}\b(?:application|registration|processing|upfront|security|any|the)?\s*(?:fee|charge|deposit)\b/i.test(clause) ||
        /\b(?:do not|don't|do not ever|never)\s+pay\b/i.test(clause)
      );
    case 'credentials-otp':
      return /\b(?:never|do not|don't|not)\s+(?:share|send|provide|give|reveal|enter|forward)\b[^.!?;,\n]{0,60}\b(?:otp|one[- ]time password|password|passcode|pin|login)\b/i.test(clause);
    case 'identity-bank':
      return /\b(?:never|do not|don't|not)\s+(?:share|send|provide|give|reveal|upload|submit)\b[^.!?;,\n]{0,60}\b(?:cnic|nicop|passport|identity|bank|iban|account|card)\b/i.test(clause);
    case 'guaranteed-outcomes':
      return (
        /\b(?:no|not|without|never)\b[^.!?;,\n]{0,45}\bguarante(?:e|ed|es)\b/i.test(clause) ||
        /\b(?:selection|admission|job|scholarship|visa)\s+is\s+not\s+guaranteed\b/i.test(clause)
      );
    case 'easy-money':
      return /\b(?:never|do not|don't|avoid|beware|no one gives)\b/i.test(clause);
    default:
      return false;
  }
}

/** Rules that match a claim rather than a request, so warnings quote them. */
const PROMISES: ReadonlySet<RuleId> = new Set(['guaranteed-outcomes', 'easy-money']);

/**
 * Educational context: "This guide explains guaranteed-visa myths" teaches about a
 * scam; it is not a guarantee. v1 applies this to guaranteed outcomes here, and to
 * WhatsApp-only inside that rule. Other rules rely on needing a request verb.
 */
export function isEducationalMention(text: string, index: number, length: number, ruleId: RuleId): boolean {
  if (!PROMISES.has(ruleId)) return false;
  const sentenceStart = Math.max(0, text.slice(0, index).search(/[^.!?\n]*$/));
  const after = text.slice(index + length);
  const endMatch = /[.!?\n]/.exec(after);
  const sentenceEnd = endMatch ? index + length + endMatch.index : text.length;
  const sentence = text.slice(sentenceStart, sentenceEnd);
  return (
    /\b(?:guide|discuss(?:es|ing)?|discussion|myth|myths|scam|scams|warning|example|privacy|safety|fraud|khabardar|dhoka)\b/i.test(sentence) &&
    // An action word in the same sentence means it is an offer after all.
    !/\b(?:pay|send|share|apply|contact|selected|selection is|we guarantee|you are guaranteed)\b/i.test(sentence)
  );
}

// Words that end a clause in Roman Urdu and Urdu. "warna" (otherwise) matters:
// in "fees bhejein warna seat nahi milegi" the "nahi" does not cancel the request.
const LOCAL_BOUNDARY = /[.!?;,\n۔،؟]|\b(?:lekin|magar|warna|but)\b|لیکن|مگر|ورنہ/g;
const LOCAL_NEGATOR = /\b(?:nahi|mat|na|baghair|bina)\b|(?<!\p{L})(?:نہیں|نہ|مت|بغیر)(?!\p{L})/u;

/** The rules where "don't" turns a match into advice. */
const NEGATABLE: ReadonlySet<RuleId> = new Set([
  'fees',
  'credentials-otp',
  'identity-bank',
  'guaranteed-outcomes',
  'task-deposits',
  'easy-money',
]);

/** The whole clause around a match, on both sides of it. */
function clauseAround(text: string, start: number, end: number): string {
  let from = 0;
  let to = text.length;
  for (const boundary of text.matchAll(LOCAL_BOUNDARY)) {
    if (boundary.index < start) from = boundary.index + boundary[0].length;
    else if (boundary.index >= end) {
      to = boundary.index;
      break;
    }
  }
  return text.slice(from, to);
}

/**
 * Urdu puts "don't" next to the verb, which often comes last ("OTP share mat
 * karein"), so this reads the whole clause. `text` must be normalised.
 */
export function isNegatedLocal(text: string, start: number, end: number, ruleId: RuleId): boolean {
  return NEGATABLE.has(ruleId) && LOCAL_NEGATOR.test(clauseAround(text, start, end));
}

/** "Khabardar, ye fraud hai" warns about a scam; it is not a promise. */
function isLocalWarning(text: string, start: number, ruleId: RuleId): boolean {
  if (!PROMISES.has(ruleId)) return false;
  const sentence = text.slice(0, start).split(/[.!?\n۔؟]/).at(-1) ?? '';
  return /\b(?:fraud|dhoka|khabardar|hoshiyar|hoshyar|jali|scam)\b|دھوکہ|دھوکا|فراڈ|خبردار|ہوشیار|جعلی/.test(sentence);
}

/** "OTP share mat karein" matches an English pattern, so check for Urdu "don't" too. */
function hasCodeSwitchedNegation(text: string, start: number, end: number, ruleId: RuleId): boolean {
  // "na" is left out: in English text it is more often noise than "don't".
  return NEGATABLE.has(ruleId) && /\b(?:mat|nahi|nahin|nhi)\b/i.test(clauseAround(text, start, end));
}

/**
 * Runs a rule's patterns in all three languages and returns evidence for each
 * match that survives the safeguards. A match that overlaps one already kept is
 * skipped, so two patterns hitting the same words give one piece of evidence.
 */
export function collectMatches(text: string, ruleId: PatternRuleId): Evidence[] {
  const kept: { start: number; end: number }[] = [];
  const keep = (start: number, end: number) => {
    if (!kept.some((span) => start < span.end && end > span.start)) kept.push({ start, end });
  };

  for (const pattern of EN_PATTERNS[ruleId]) {
    for (const match of text.matchAll(pattern)) {
      const start = match.index;
      const length = match[0].length;
      if (
        !isNegated(text, start, length, ruleId) &&
        !isEducationalMention(text, start, length, ruleId) &&
        !hasCodeSwitchedNegation(text, start, start + length, ruleId)
      ) {
        keep(start, start + length);
      }
    }
  }

  const local = normalise(text);
  for (const pattern of [...ROMAN_UR_PATTERNS[ruleId], ...UR_PATTERNS[ruleId]]) {
    for (const match of local.text.matchAll(pattern)) {
      const start = match.index;
      const end = start + match[0].length;
      if (!isNegatedLocal(local.text, start, end, ruleId) && !isLocalWarning(local.text, start, ruleId)) {
        const original = local.toOriginal(start, end);
        keep(original.start, original.end);
      }
    }
  }

  return kept.map(({ start, end }) => snippet(text, start, end - start));
}
