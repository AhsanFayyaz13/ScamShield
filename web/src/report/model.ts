// Builds everything the report page shows, as plain data.

import { OFFICIAL_DIRECTORY } from '../domain/directory';
import { extractEmails, extractLinks } from '../domain/links';
import { checkWebsite } from '../domain/websiteCheck';
import { RULES } from '../rules/rules';
import { LOW_MAX, MAX_SCORE, MEDIUM_MAX, WEIGHTS, analyze } from '../rules/score';
import type { Band, Evidence, Flag } from '../rules/types';
import { buildChecklist } from './checklist';
import {
  BAND_COPY,
  DISCLAIMER,
  EXAMPLE_LABELS,
  LIMITED_CONTEXT_WARNING,
  NO_FLAGS,
  WEBSITE_CHECK_NOTE,
  WEBSITE_STATUS,
} from './content';
import { findExample } from './examples';
import { buildNextSteps } from './nextSteps';
import type { BreakdownRow, MarkedText, Meter, Report, ReportFlag, WebsiteCheckView } from './types';

/** v1 checks at most eight addresses per message, to keep the report readable. */
export const MAX_WEBSITE_CHECKS = 8;

/** Every link and email address in the message, checked as text against the directory. */
export function buildWebsiteChecks(text: string): WebsiteCheckView[] {
  const inputs = [...extractLinks(text).map((link) => link.raw), ...extractEmails(text)];
  const views: WebsiteCheckView[] = [];
  for (const input of inputs.slice(0, MAX_WEBSITE_CHECKS)) {
    const result = checkWebsite(input, OFFICIAL_DIRECTORY);
    if (result.status === 'invalid') continue;
    views.push({
      hostname: result.parsed.hostname,
      fromEmail: result.parsed.fromEmail,
      status: result.status,
      statusLabel:
        result.status === 'official' && result.official
          ? `Exact match: ${result.official.name}`
          : WEBSITE_STATUS[result.status === 'lookalike' ? 'lookalike' : 'unknown'],
      signals: result.signals.map(({ level, text: signalText }) => ({ level, text: signalText })),
    });
  }
  return views;
}

/** v1 shows at most three pieces of evidence per rule. */
export const MAX_EVIDENCE_SHOWN = 3;

// Keeps the meter marker off the very edge so it is always visible.
const MARKER_MIN = 1.5;
const MARKER_MAX = 98.5;

export function splitEvidence(evidence: Evidence): MarkedText {
  return {
    before: evidence.text.slice(0, evidence.matchStart),
    match: evidence.text.slice(evidence.matchStart, evidence.matchEnd),
    after: evidence.text.slice(evidence.matchEnd),
  };
}

function strengthOf(weight: number): ReportFlag['strength'] {
  if (weight >= 25) return 'strong';
  if (weight >= 15) return 'moderate';
  return 'minor';
}

function toReportFlag(flag: Flag): ReportFlag {
  return {
    id: flag.id,
    title: flag.title,
    description: flag.description,
    weight: flag.weight,
    strength: strengthOf(flag.weight),
    evidence: flag.evidence.slice(0, MAX_EVIDENCE_SHOWN).map(splitEvidence),
    moreEvidence: Math.max(0, flag.evidence.length - MAX_EVIDENCE_SHOWN),
  };
}

export function buildMeter(score: number, band: Band): Meter {
  return {
    markerPercent: Math.max(MARKER_MIN, Math.min(MARKER_MAX, score)),
    zones: [
      { band: 'Low', label: `Low 0–${LOW_MAX}`, widthPercent: LOW_MAX + 1 },
      { band: 'Medium', label: `Medium ${LOW_MAX + 1}–${MEDIUM_MAX}`, widthPercent: MEDIUM_MAX - LOW_MAX },
      { band: 'High', label: `High ${MEDIUM_MAX + 1}–${MAX_SCORE}`, widthPercent: MAX_SCORE - MEDIUM_MAX - 1 },
    ],
    label: `Score ${score} out of ${MAX_SCORE}: ${band} risk indicators`,
  };
}

/** Every rule, matched or not, so the user can see what was checked. */
export function buildBreakdown(matchedIds: ReadonlySet<string>): BreakdownRow[] {
  return RULES.map((rule) => {
    const matched = matchedIds.has(rule.id);
    const weight = WEIGHTS[rule.id];
    return { id: rule.id, title: rule.title, weight, matched, points: matched ? weight : 0 };
  });
}

export function buildReport(input: string): Report {
  const text = input.trim();
  const analysis = analyze(text);
  const copy = BAND_COPY[analysis.band];
  const exampleType = findExample(text)?.type ?? null;
  const ruleWord = analysis.flags.length === 1 ? 'rule' : 'rules';

  return {
    band: analysis.band,
    title: copy.title,
    summary: copy.summary,
    score: analysis.score,
    rawScore: analysis.rawScore,
    capped: analysis.rawScore > MAX_SCORE,
    rulesMatched: analysis.flags.length,
    rulesTotal: RULES.length,
    meter: buildMeter(analysis.score, analysis.band),
    disclaimer: DISCLAIMER,
    limitedContextWarning: analysis.limitedContext ? LIMITED_CONTEXT_WARNING : null,
    flags: analysis.flags.map(toReportFlag),
    noFlags: analysis.flags.length ? null : NO_FLAGS,
    breakdown: buildBreakdown(new Set(analysis.flags.map((flag) => flag.id))),
    websiteChecks: buildWebsiteChecks(text),
    websiteNote: WEBSITE_CHECK_NOTE,
    checklist: buildChecklist(analysis, text),
    nextSteps: buildNextSteps(analysis, text),
    exampleType,
    exampleLabel: exampleType ? EXAMPLE_LABELS[exampleType] : null,
    announcement: `Report ready. ${copy.title}: score ${analysis.score} out of ${MAX_SCORE}, ${analysis.flags.length} ${ruleWord} matched.`,
  };
}
