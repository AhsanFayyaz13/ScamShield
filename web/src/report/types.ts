// The report as plain data. ui/render.ts draws exactly this and decides nothing.

import type { SignalLevel } from '../domain/types';
import type { Band, RuleId } from '../rules/types';
import type { ExampleType } from './examples';

/** A snippet split around its match, ready to draw with the match highlighted. */
export interface MarkedText {
  before: string;
  match: string;
  after: string;
}

export interface ReportFlag {
  id: RuleId;
  title: string;
  description: string;
  weight: number;
  /** How strong a signal this rule is, from its weight. Used for styling only. */
  strength: 'strong' | 'moderate' | 'minor';
  /** Up to three pieces of evidence. */
  evidence: MarkedText[];
  /** How many more matches there were beyond those shown. */
  moreEvidence: number;
}

export interface BreakdownRow {
  id: RuleId;
  title: string;
  weight: number;
  matched: boolean;
  points: number;
}

export interface MeterZone {
  band: Band;
  label: string;
  /** Share of the meter's width, in percent. */
  widthPercent: number;
}

export interface Meter {
  /** Where the marker sits, in percent, kept just inside the ends so it stays visible. */
  markerPercent: number;
  zones: MeterZone[];
  /** Text alternative for the meter graphic. */
  label: string;
}

export interface LinkRef {
  label: string;
  href: string;
}

export interface ChecklistItem {
  id: string;
  title: string;
  body: string;
  /** Domains to look up, shown as code chips. */
  domains: string[];
  links: LinkRef[];
}

export interface ActionLink extends LinkRef {
  kind: 'external' | 'tel' | 'mailto';
  primary?: boolean;
}

export interface PlatformStep {
  name: string;
  href: string;
  how: string;
}

export interface NextStep {
  id: string;
  title: string;
  body: string;
  /** Set on the first step, which changes with the band. */
  band?: Band;
  actions: ActionLink[];
  platforms: PlatformStep[];
}

/** One link or email address from the message, checked against the official directory. */
export interface WebsiteCheckView {
  /** The complete hostname, always shown in full so the user can inspect it. */
  hostname: string;
  /** True when the input was an email address. */
  fromEmail: boolean;
  status: 'official' | 'lookalike' | 'unknown';
  statusLabel: string;
  signals: { level: SignalLevel; text: string }[];
  /** The domain to send if the user asks for its age; null when a lookup cannot work. */
  ageDomain: string | null;
}

export interface SecondOpinion {
  percent: number;
  summary: string;
  words: string[];
  disagreement: string | null;
}

export interface Report {
  band: Band;
  title: string;
  summary: string;
  score: number;
  rawScore: number;
  /** Set when trained weights are in use: the value before any rule is added. */
  startingValue: number | null;
  /** Null until a text model has been trained. */
  secondOpinion: SecondOpinion | null;
  /** True when the raw total was above 100 and the score shows the cap. */
  capped: boolean;
  rulesMatched: number;
  rulesTotal: number;
  meter: Meter;
  disclaimer: string;
  limitedContextWarning: string | null;
  flags: ReportFlag[];
  noFlags: { title: string; body: string } | null;
  breakdown: BreakdownRow[];
  /** Empty when the message has no links or email addresses. */
  websiteChecks: WebsiteCheckView[];
  websiteNote: string;
  checklist: ChecklistItem[];
  nextSteps: NextStep[];
  /** Set when the text is one of the built-in demo examples. */
  exampleType: ExampleType | null;
  /** The tag shown on a demo example, e.g. "Demo: scam example". */
  exampleLabel: string | null;
  /** The redacted plain-text copy of this report. */
  shareText: string;
  /** One sentence for screen readers when the report appears. */
  announcement: string;
}
