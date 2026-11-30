// Safeguards that stop a phrase match from counting when the context says otherwise.
// Ported from v1 rules.js. "One count per rule" lives in score.ts, which adds each
// matched rule's weight once however much evidence it has.

import type { Evidence, RuleId } from './types';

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
  const boundaries = [...before.matchAll(/[.!?;,\n]|:(?!\/\/|\d)|\b(?:but|however|although|except)\b/gi)];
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
    default:
      return false;
  }
}

/**
 * Educational context: "This guide explains guaranteed-visa myths" teaches about a
 * scam; it is not a guarantee. v1 applies this to guaranteed outcomes here, and to
 * WhatsApp-only inside that rule. Other rules rely on needing a request verb.
 */
export function isEducationalMention(text: string, index: number, length: number, ruleId: RuleId): boolean {
  if (ruleId !== 'guaranteed-outcomes') return false;
  const sentenceStart = Math.max(0, text.slice(0, index).search(/[^.!?\n]*$/));
  const after = text.slice(index + length);
  const endMatch = /[.!?\n]/.exec(after);
  const sentenceEnd = endMatch ? index + length + endMatch.index : text.length;
  const sentence = text.slice(sentenceStart, sentenceEnd);
  return (
    /\b(?:guide|discuss(?:es|ing)?|discussion|myth|myths|scam|scams|warning|example|privacy|safety)\b/i.test(sentence) &&
    // An action word in the same sentence means it is an offer after all.
    !/\b(?:pay|send|share|apply|contact|selected|selection is|we guarantee|you are guaranteed)\b/i.test(sentence)
  );
}

/**
 * Runs a rule's patterns and returns evidence for each match that survives the
 * safeguards. A match that overlaps one already kept is skipped, so two patterns
 * hitting the same words give one piece of evidence.
 */
export function collectMatches(text: string, patterns: readonly RegExp[], ruleId: RuleId): Evidence[] {
  const evidence: Evidence[] = [];
  const kept: { start: number; end: number }[] = [];
  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern)) {
      const start = match.index ?? 0;
      const end = start + match[0].length;
      const overlaps = kept.some((span) => start < span.end && end > span.start);
      if (
        !overlaps &&
        !isNegated(text, start, match[0].length, ruleId) &&
        !isEducationalMention(text, start, match[0].length, ruleId)
      ) {
        kept.push({ start, end });
        evidence.push(snippet(text, start, match[0].length));
      }
    }
  }
  return evidence;
}
