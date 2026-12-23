// Runs every rule over a message and turns the matches into a score and band.

import { extractLinks, isLinkOnly } from '../domain/links';
import { RULES } from './rules';
import type { Analysis, Band, Flag, RuleId } from './types';
import weightsFile from './weights.v1.json';

// Typed as a full RuleId map, so a missing rule in the JSON is a compile error.
export const WEIGHTS: Record<RuleId, number> = weightsFile.weights;

export const MAX_SCORE = 100;
/** Bands from v1: Low 0–14, Medium 15–39, High 40–100. */
export const LOW_MAX = 14;
export const MEDIUM_MAX = 39;

/** Below this many characters, the report warns that there is little to go on. */
export const MIN_CONTEXT_LENGTH = 30;

/** How matched rules become a score. v1 adds points; a trained file uses log-odds. */
export interface Scoring {
  weights: Record<RuleId, number>;
  /** Null for v1 points. Otherwise score = 100 × sigmoid(intercept + Σ weights). */
  intercept: number | null;
  mediumFrom: number;
  highFrom: number;
}

export const V1_SCORING: Scoring = { weights: WEIGHTS, intercept: null, mediumFrom: LOW_MAX + 1, highFrom: MEDIUM_MAX + 1 };

export function bandFor(score: number, scoring: Scoring = V1_SCORING): Band {
  if (score >= scoring.highFrom) return 'High';
  return score >= scoring.mediumFrom ? 'Medium' : 'Low';
}

export function analyze(input: string, scoring: Scoring = V1_SCORING): Analysis {
  const text = input.trim();
  const links = extractLinks(text);
  const context = { links };

  const flags: Flag[] = [];
  for (const rule of RULES) {
    const { matched, evidence } = rule.detect(text, context);
    if (!matched) continue;
    flags.push({
      id: rule.id,
      title: rule.title,
      description: rule.description,
      weight: scoring.weights[rule.id],
      evidence,
    });
  }

  // One count per rule: each matched rule adds its weight once,
  // however many times it matched.
  const total = flags.reduce((sum, flag) => sum + flag.weight, scoring.intercept ?? 0);
  const rawScore = scoring.intercept === null ? total : Math.round(100 / (1 + Math.exp(-total)));
  const score = Math.min(MAX_SCORE, rawScore);

  return {
    score,
    rawScore,
    band: bandFor(score, scoring),
    flags,
    links: links.map(({ hostname, knownOfficial, usesHttps }) => ({ hostname, knownOfficial, usesHttps })),
    limitedContext: isLinkOnly(text) || text.length < MIN_CONTEXT_LENGTH,
  };
}
