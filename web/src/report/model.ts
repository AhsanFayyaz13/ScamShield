// Builds everything the report page shows, as plain data.

import { OFFICIAL_DIRECTORY } from '../domain/directory';
import { extractEmails, extractLinks } from '../domain/links';
import { FREE_HOSTS, checkWebsite } from '../domain/websiteCheck';
import { RULES } from '../rules/rules';
import type { Models } from '../model/load';
import { MAX_SCORE, V1_SCORING, analyze, type Scoring } from '../rules/score';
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
import { buildSecondOpinion } from './secondOpinion';
import { buildNextSteps } from './nextSteps';
import { buildShareText } from './share';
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
    const { hostname, registrable, isIp } = result.parsed;
    // .pk has no RDAP service, and a free host's age says nothing about the page on it.
    const canLookUp = !isIp && !hostname.endsWith('.pk') && !FREE_HOSTS.has(registrable) && !FREE_HOSTS.has(hostname);
    views.push({
      ageDomain: canLookUp ? registrable : null,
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

function strengthOf(weight: number, learned: boolean): ReportFlag['strength'] {
  if (weight >= (learned ? 2 : 25)) return 'strong';
  if (weight >= (learned ? 1 : 15)) return 'moderate';
  return 'minor';
}

function toReportFlag(flag: Flag, learned: boolean): ReportFlag {
  return {
    id: flag.id,
    title: flag.title,
    description: flag.description,
    weight: flag.weight,
    strength: strengthOf(flag.weight, learned),
    evidence: flag.evidence.slice(0, MAX_EVIDENCE_SHOWN).map(splitEvidence),
    moreEvidence: Math.max(0, flag.evidence.length - MAX_EVIDENCE_SHOWN),
  };
}

export function buildMeter(score: number, band: Band, scoring: Scoring = V1_SCORING): Meter {
  const { mediumFrom, highFrom } = scoring;
  return {
    markerPercent: Math.max(MARKER_MIN, Math.min(MARKER_MAX, score)),
    zones: [
      { band: 'Low', label: `Low 0–${mediumFrom - 1}`, widthPercent: mediumFrom },
      { band: 'Medium', label: `Medium ${mediumFrom}–${highFrom - 1}`, widthPercent: highFrom - mediumFrom },
      { band: 'High', label: `High ${highFrom}–${MAX_SCORE}`, widthPercent: MAX_SCORE - highFrom },
    ],
    label: `Score ${score} out of ${MAX_SCORE}: ${band} risk indicators`,
  };
}

/** Every rule, matched or not, so the user can see what was checked. */
export function buildBreakdown(matchedIds: ReadonlySet<string>, scoring: Scoring = V1_SCORING): BreakdownRow[] {
  return RULES.map((rule) => {
    const matched = matchedIds.has(rule.id);
    const weight = scoring.weights[rule.id];
    return { id: rule.id, title: rule.title, weight, matched, points: matched ? weight : 0 };
  });
}

export function buildReport(input: string, models: Models = {}): Report {
  const text = input.trim();
  const scoring = models.scoring ?? V1_SCORING;
  const learned = scoring.intercept !== null;
  const analysis = analyze(text, scoring);
  const copy = BAND_COPY[analysis.band];
  const exampleType = findExample(text)?.type ?? null;
  const websiteChecks = buildWebsiteChecks(text);
  const ruleWord = analysis.flags.length === 1 ? 'rule' : 'rules';

  return {
    band: analysis.band,
    title: copy.title,
    summary: copy.summary,
    score: analysis.score,
    rawScore: analysis.rawScore,
    capped: analysis.rawScore > MAX_SCORE,
    startingValue: scoring.intercept,
    secondOpinion: models.textModel ? buildSecondOpinion(models.textModel, text, analysis.band) : null,
    rulesMatched: analysis.flags.length,
    rulesTotal: RULES.length,
    meter: buildMeter(analysis.score, analysis.band, scoring),
    disclaimer: DISCLAIMER,
    limitedContextWarning: analysis.limitedContext ? LIMITED_CONTEXT_WARNING : null,
    flags: analysis.flags.map((flag) => toReportFlag(flag, learned)),
    noFlags: analysis.flags.length ? null : NO_FLAGS,
    breakdown: buildBreakdown(new Set(analysis.flags.map((flag) => flag.id)), scoring),
    websiteChecks,
    shareText: buildShareText(text, analysis, websiteChecks, learned),
    websiteNote: WEBSITE_CHECK_NOTE,
    checklist: buildChecklist(analysis, text),
    nextSteps: buildNextSteps(analysis, text),
    exampleType,
    exampleLabel: exampleType ? EXAMPLE_LABELS[exampleType] : null,
    announcement: `Report ready. ${copy.title}: score ${analysis.score} out of ${MAX_SCORE}, ${analysis.flags.length} ${ruleWord} matched.`,
  };
}
