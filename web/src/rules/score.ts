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

export function bandFor(score: number): Band {
  if (score <= LOW_MAX) return 'Low';
  if (score <= MEDIUM_MAX) return 'Medium';
  return 'High';
}

export function analyze(input: string): Analysis {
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
      weight: WEIGHTS[rule.id],
      evidence,
    });
  }

  // One count per rule: each matched rule adds its weight once,
  // however many times it matched.
  const rawScore = flags.reduce((sum, flag) => sum + flag.weight, 0);
  const score = Math.min(MAX_SCORE, rawScore);

  return {
    score,
    rawScore,
    band: bandFor(score),
    flags,
    links: links.map(({ hostname, knownOfficial, usesHttps }) => ({ hostname, knownOfficial, usesHttps })),
    limitedContext: isLinkOnly(text, links) || text.length < MIN_CONTEXT_LENGTH,
  };
}
