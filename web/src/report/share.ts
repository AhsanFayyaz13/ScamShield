// The plain-text report behind "Copy redacted report".

import type { Analysis } from '../rules/types';
import { BAND_COPY, DISCLAIMER } from './content';
import { redact } from './redact';
import type { WebsiteCheckView } from './types';

export function buildShareText(message: string, analysis: Analysis, sites: readonly WebsiteCheckView[], learned = false): string {
  const lines = [
    `ScamShield check: ${BAND_COPY[analysis.band].title} (score ${analysis.score} out of 100)`,
    DISCLAIMER,
    '',
    analysis.flags.length ? 'Warning signs found:' : 'No listed red flags matched.',
  ];
  for (const flag of analysis.flags) {
    // Only the matched words, so a snippet can never cut a number in half and slip past redaction.
    const matched = flag.evidence.map((e) => `"${e.text.slice(e.matchStart, e.matchEnd)}"`);
    lines.push(`- ${flag.title} (${learned ? `weight ${flag.weight.toFixed(2)}` : `+${flag.weight}`}): ${matched.join(', ')}`);
  }
  if (sites.length) {
    lines.push('', 'Websites and email domains:', ...sites.map((site) => `- ${site.hostname}: ${site.statusLabel}`));
  }
  lines.push('', 'Message:', message);
  // Redact the finished text, so nothing added above can skip it.
  return redact(lines.join('\n'));
}
