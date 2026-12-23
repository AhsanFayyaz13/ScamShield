// Draws the report. Everything shown comes from the Report built in report/model.ts;
// this file only decides how it looks.

import type { VisaDestination } from '../domain/directory';
import type { Example } from '../report/examples';
import type {
  ActionLink,
  BreakdownRow,
  ChecklistItem,
  MarkedText,
  Meter,
  NextStep,
  Report,
  ReportFlag,
} from '../report/types';
import { externalLink, h } from './dom';

function actionLink(action: ActionLink): HTMLElement {
  const className = action.primary ? 'action-link primary' : 'action-link';
  return action.kind === 'external'
    ? externalLink(action.label, action.href, className)
    : h('a', { href: action.href, class: className, text: action.label });
}

function renderHeader(report: Report): HTMLElement {
  return h(
    'header',
    { class: 'report-header' },
    h(
      'div',
      { class: 'report-heading' },
      h(
        'div',
        { class: 'badge-row' },
        h(
          'span',
          { class: `risk-badge ${report.band.toLowerCase()}` },
          h('span', { class: 'badge-dot', 'aria-hidden': 'true' }),
          h('span', { class: 'visually-hidden', text: 'Risk level: ' }),
          report.band,
        ),
        report.exampleLabel ? h('span', { class: 'example-tag', text: report.exampleLabel }) : null,
      ),
      h('h2', { id: 'report-title', tabindex: '-1', text: report.title }),
      h('p', { class: 'report-summary', text: report.summary }),
    ),
    h(
      'div',
      { class: 'score-panel' },
      h('span', { class: 'score-value', text: report.score }),
      h('span', { class: 'score-caption', text: report.startingValue === null ? 'risk points out of 100' : 'risk score out of 100' }),
      h('span', { class: 'score-rules', text: `${report.rulesMatched} of ${report.rulesTotal} rules matched` }),
    ),
  );
}

function renderMeter(meter: Meter): HTMLElement {
  return h(
    'div',
    { class: 'meter' },
    h(
      'div',
      { class: 'meter-track', role: 'img', 'aria-label': meter.label },
      meter.zones.map((zone) =>
        h('span', { class: `meter-zone ${zone.band.toLowerCase()}`, style: `width:${zone.widthPercent}%` }),
      ),
      h('span', { class: 'meter-marker', style: `left:${meter.markerPercent}%` }),
    ),
    h(
      'div',
      { class: 'meter-scale', 'aria-hidden': 'true' },
      meter.zones.map((zone) => h('span', { text: zone.label })),
    ),
  );
}

function renderEvidence(item: MarkedText): HTMLElement {
  return h('li', {}, h('q', {}, item.before, h('mark', { text: item.match }), item.after));
}

/** v1 weights are whole points; trained weights are decimals (log-odds). */
const weightText = (weight: number, learned: boolean) => (learned ? weight.toFixed(2) : String(weight));

function renderFlag(flag: ReportFlag, learned: boolean): HTMLElement {
  return h(
    'li',
    { class: `flag ${flag.strength}` },
    h(
      'div',
      { class: 'flag-head' },
      h('h4', { text: flag.title }),
      h('span', {
        class: 'flag-points',
        text: `+${weightText(flag.weight, learned)}`,
        'aria-label': learned ? `weight ${weightText(flag.weight, learned)}` : `${flag.weight} points`,
      }),
    ),
    h('p', { class: 'flag-description', text: flag.description }),
    h('p', { class: 'evidence-label', text: 'Matched text' }),
    h('ul', { class: 'evidence-list' }, flag.evidence.map(renderEvidence)),
    flag.moreEvidence > 0
      ? h('p', { class: 'evidence-more', text: `and ${flag.moreEvidence} more ${flag.moreEvidence === 1 ? 'match' : 'matches'}` })
      : null,
  );
}

function renderFlags(report: Report): HTMLElement {
  return h(
    'section',
    { class: 'card flags-card', 'aria-labelledby': 'flags-title' },
    h('h3', { id: 'flags-title', text: 'Red flags found' }),
    report.noFlags
      ? h('div', { class: 'no-flags' }, h('strong', { text: report.noFlags.title }), h('p', { text: report.noFlags.body }))
      : h('ol', { class: 'flag-list' }, report.flags.map((flag) => renderFlag(flag, report.startingValue !== null))),
  );
}

function renderBreakdownRow(row: BreakdownRow, learned: boolean): HTMLElement {
  return h(
    'tr',
    { class: row.matched ? 'matched' : null },
    h(
      'th',
      { scope: 'row' },
      h('span', { class: `rule-state ${row.matched ? 'yes' : 'no'}`, 'aria-hidden': 'true', text: row.matched ? '✓' : '–' }),
      h('span', { class: 'visually-hidden', text: row.matched ? 'Matched: ' : 'Not matched: ' }),
      row.title,
    ),
    h('td', { text: weightText(row.weight, learned) }),
    h('td', { class: 'points', text: row.matched ? `+${weightText(row.points, learned)}` : '0' }),
  );
}

function renderBreakdown(report: Report): HTMLElement {
  return h(
    'section',
    { class: 'card breakdown-card', 'aria-labelledby': 'breakdown-title' },
    h('h3', { id: 'breakdown-title', text: 'Score breakdown' }),
    h(
      'div',
      { class: 'table-scroll' },
      h(
        'table',
        { class: 'breakdown-table' },
        h('caption', { text: 'Every rule checked, with the points it added' }),
        h(
          'thead',
          {},
          h('tr', {}, h('th', { scope: 'col', text: 'Rule' }), h('th', { scope: 'col', text: 'Weight' }), h('th', { scope: 'col', text: 'Points' })),
        ),
        h('tbody', {}, report.breakdown.map((row) => renderBreakdownRow(row, report.startingValue !== null))),
        renderTotals(report),
      ),
    ),
  );
}

function totalRow(label: string, value: string | number, final = false): HTMLElement {
  return h('tr', {}, h('th', { scope: 'row', text: label }), h('td', {}), h('td', { class: final ? 'points final' : 'points', text: value }));
}

function renderTotals(report: Report): HTMLElement {
  if (report.startingValue === null) {
    return h(
      'tfoot',
      {},
      totalRow('Raw total', report.rawScore),
      totalRow(report.capped ? 'Final score, capped at 100' : 'Final score', report.score, true),
    );
  }
  // Trained weights: show every part of the sum that the score comes from.
  const total = report.breakdown.reduce((sum, row) => sum + row.points, report.startingValue);
  return h(
    'tfoot',
    {},
    totalRow('Starting value (before any rule)', report.startingValue.toFixed(2)),
    totalRow('Total of starting value and matched weights', total.toFixed(2)),
    totalRow('Final score: the total on a 0–100 scale', report.score, true),
  );
}

function renderSecondOpinion(report: Report): HTMLElement | null {
  const opinion = report.secondOpinion;
  if (!opinion) return null;
  return h(
    'section',
    { class: 'card opinion-card', 'aria-labelledby': 'opinion-title' },
    h('h3', { id: 'opinion-title', text: 'Second opinion: text model' }),
    h('p', { class: 'card-note', text: 'A separate estimate from the wording alone. It is not part of the score above.' }),
    h('p', {}, h('strong', { text: `${opinion.percent} out of 100. ` }), opinion.summary),
    opinion.words.length ? h('p', { class: 'domain-chips' }, 'Words that raised it: ', opinion.words.map((word) => h('code', { text: word }))) : null,
    opinion.disagreement ? h('p', { class: 'context-warning', text: opinion.disagreement }) : null,
  );
}

function renderAgeCheck(domain: string): HTMLElement {
  return h(
    'div',
    { class: 'age-check' },
    h('button', { type: 'button', class: 'button secondary small', 'data-age-domain': domain, text: 'Check domain age' }),
    h('span', { class: 'hint', text: ` Sends only “${domain}” to rdap.org and the domain registry.` }),
    h('p', { class: 'age-result', 'aria-live': 'polite' }),
  );
}

function renderWebsiteChecks(report: Report): HTMLElement | null {
  if (report.websiteChecks.length === 0) return null;
  return h(
    'section',
    { class: 'card site-card', 'aria-labelledby': 'site-title' },
    h('h3', { id: 'site-title', text: 'Website and email check' }),
    h('p', { class: 'card-note', text: report.websiteNote }),
    h(
      'ul',
      { class: 'site-list' },
      report.websiteChecks.map((site) =>
        h(
          'li',
          { class: `site ${site.status}` },
          h(
            'div',
            { class: 'site-head' },
            h('code', { class: 'site-host', text: site.hostname }),
            site.fromEmail ? h('span', { class: 'site-kind', text: 'email domain' }) : null,
            h('span', { class: `site-status ${site.status}`, text: site.statusLabel }),
          ),
          site.signals.length
            ? h('ul', { class: 'site-signals' }, site.signals.map((signal) => h('li', { class: `signal ${signal.level}`, text: signal.text })))
            : null,
          site.ageDomain ? renderAgeCheck(site.ageDomain) : null,
        ),
      ),
    ),
  );
}

function renderChecklistItem(item: ChecklistItem): HTMLElement {
  const id = `check-${item.id}`;
  return h(
    'li',
    { class: 'check-item' },
    h('input', { type: 'checkbox', id }),
    h(
      'label',
      { for: id },
      h('strong', { text: item.title }),
      h('span', { class: 'check-body', text: item.body }),
    ),
    item.domains.length ? h('p', { class: 'domain-chips' }, item.domains.map((domain) => h('code', { text: domain }))) : null,
    item.links.length ? h('p', { class: 'check-links' }, item.links.map((link) => externalLink(link.label, link.href))) : null,
  );
}

function renderChecklist(items: ChecklistItem[]): HTMLElement {
  return h(
    'section',
    { class: 'card checklist-card', 'aria-labelledby': 'checklist-title' },
    h('h3', { id: 'checklist-title', text: 'Verification checklist' }),
    h('p', { class: 'card-note', text: 'Tick each step as you do it. Nothing you tick is saved or sent.' }),
    h('ol', { class: 'checklist' }, items.map(renderChecklistItem)),
  );
}

function renderNextStep(step: NextStep): HTMLElement {
  return h(
    'li',
    { class: step.band ? `next-step first-step ${step.band.toLowerCase()}` : 'next-step' },
    h('strong', { text: step.title }),
    h('span', { class: 'step-body', text: step.body }),
    step.actions.length ? h('p', { class: 'action-links' }, step.actions.map(actionLink)) : null,
    step.platforms.length
      ? h(
          'ul',
          { class: 'platform-list' },
          step.platforms.map((platform) =>
            h('li', {}, externalLink(platform.name, platform.href), h('small', { text: platform.how })),
          ),
        )
      : null,
  );
}

function renderNextSteps(steps: NextStep[]): HTMLElement {
  return h(
    'section',
    { class: 'card next-card', 'aria-labelledby': 'next-title' },
    h('h3', { id: 'next-title', text: 'What to do next' }),
    h('ol', { class: 'next-steps' }, steps.map(renderNextStep)),
  );
}

export function renderReport(report: Report): HTMLElement {
  return h(
    'article',
    { class: `report report-${report.band.toLowerCase()}`, 'aria-labelledby': 'report-title' },
    renderHeader(report),
    renderMeter(report.meter),
    h('p', { class: 'disclaimer' }, h('strong', { text: report.disclaimer })),
    report.limitedContextWarning ? h('p', { class: 'context-warning', text: report.limitedContextWarning }) : null,
    h('div', { class: 'report-columns' }, renderFlags(report), renderBreakdown(report)),
    renderSecondOpinion(report),
    renderWebsiteChecks(report),
    h('div', { class: 'report-columns' }, renderChecklist(report.checklist), renderNextSteps(report.nextSteps)),
    h(
      'div',
      { class: 'report-actions' },
      h('button', { type: 'button', class: 'button primary', 'data-action': 'copy-report', text: 'Copy redacted report' }),
      h('button', { type: 'button', class: 'button secondary', 'data-action': 'check-another', text: 'Check another message' }),
    ),
    h('p', { class: 'copy-status', 'aria-live': 'polite' }),
  );
}

function labelledLink(label: string, url: string | null, fallback: string): HTMLElement {
  return h('p', {}, h('strong', { text: `${label}: ` }), url ? externalLink(fallback, url) : fallback);
}

function renderDestination(d: VisaDestination): HTMLElement {
  return h(
    'li',
    {},
    h(
      'details',
      { class: 'visa-card' },
      h('summary', { text: d.name }),
      labelledLink('Official information', d.info, 'Government information page'),
      labelledLink('Apply', d.apply, 'Official application route'),
      labelledLink('Embassy or mission', d.embassy, 'Mission page'),
      labelledLink('Service centre in Pakistan', d.centreUrl, d.centre),
      d.centreUrl ? h('p', { class: 'hint', text: d.centre }) : null,
      h('p', {}, h('strong', { text: 'Locations: ' }), d.cities),
      labelledLink('Adviser register', d.registryUrl, d.registry),
      h('p', { class: 'visa-warning' }, h('strong', { text: 'Warning: ' }), d.warning, ' ', externalLink('Source', d.warningUrl)),
      h('p', { class: 'domain-chips' }, h('strong', { text: 'Recognised domains: ' }), d.domains.map((domain) => h('code', { text: domain }))),
    ),
  );
}

export function renderVisaDirectory(destinations: readonly VisaDestination[], checkedLabel: string, caution: string): HTMLElement {
  return h(
    'section',
    { class: 'visa-directory', 'aria-labelledby': 'visa-title' },
    h('h1', { id: 'visa-title', tabindex: '-1', text: 'Verify visa websites' }),
    h('p', {
      class: 'hint',
      text: `Official routes for applicants in Pakistan, checked on ${checkedLabel}. Operators, fees and portals change, so recheck before you pay or travel. ${caution}`,
    }),
    h('ul', { class: 'visa-list' }, destinations.map(renderDestination)),
  );
}

export function renderExamples(examples: readonly Example[]): HTMLElement {
  return h(
    'ul',
    { class: 'example-list' },
    examples.map((example) =>
      h(
        'li',
        {},
        h(
          'button',
          { type: 'button', class: 'example-button', 'data-example-id': example.id },
          h('span', { class: `example-type ${example.type === 'scam' ? 'scam' : 'legit'}`, text: example.type === 'scam' ? 'Scam' : 'Legitimate-looking' }),
          h('span', { class: 'example-label', text: example.label }),
        ),
      ),
    ),
  );
}
