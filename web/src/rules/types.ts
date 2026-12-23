// Shared types for the rule engine.

export type RuleId =
  | 'fees'
  | 'credentials-otp'
  | 'identity-bank'
  | 'guaranteed-outcomes'
  | 'task-deposits'
  | 'urgency'
  | 'personal-email'
  | 'whatsapp-only'
  | 'implausible-pay'
  | 'sloppy-phrasing'
  | 'suspicious-url'
  | 'easy-money';

export type Band = 'Low' | 'Medium' | 'High';

/** The rules that are phrase matches, so each needs patterns in every language. */
export type PatternRuleId = Exclude<RuleId, 'personal-email' | 'implausible-pay' | 'suspicious-url'>;

export type PatternSet = Record<PatternRuleId, RegExp[]>;

/** A link found in the text. Links are parsed as strings and never opened. */
export interface Link {
  raw: string;
  hostname: string;
  knownOfficial: boolean;
  usesHttps: boolean;
  /** Non-empty when the URL has credentials before the host, e.g. user@host. */
  username: string;
}

/** Things worked out once per message and shared by rules that need them. */
export interface RuleContext {
  links: Link[];
}

/**
 * A short piece of the message around one match. matchStart and matchEnd mark
 * the matched part inside `text`, so the report can highlight it.
 */
export interface Evidence {
  text: string;
  matchStart: number;
  matchEnd: number;
}

/** What every rule returns (CLAUDE.md, Detection design). */
export interface RuleResult {
  id: RuleId;
  matched: boolean;
  evidence: Evidence[];
}

export interface Rule {
  id: RuleId;
  title: string;
  description: string;
  detect(text: string, context: RuleContext): RuleResult;
}

/** A matched rule as shown in the report: every point traces to one of these. */
export interface Flag {
  id: RuleId;
  title: string;
  description: string;
  weight: number;
  evidence: Evidence[];
}

export interface Analysis {
  /** Public score, capped at 100. */
  score: number;
  /** Uncapped sum of matched weights, kept so the cap is visible in tests. */
  rawScore: number;
  band: Band;
  flags: Flag[];
  links: Pick<Link, 'hostname' | 'knownOfficial' | 'usesHttps'>[];
  /** True for very short or link-only input, so the UI can warn about it. */
  limitedContext: boolean;
}
