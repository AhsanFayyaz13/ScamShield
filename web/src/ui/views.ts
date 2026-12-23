// The reference pages: scam patterns, scholarships and reporting. Drawing only.

import type { Accuracy, MetricTable } from '../report/accuracy';
import type { ScamPattern, ScholarshipGuide } from '../report/education';
import type { ReportingRoute } from '../report/reporting';
import { externalLink, h } from './dom';

export function renderPatterns(patterns: readonly ScamPattern[]): HTMLElement {
  return h(
    'div',
    {},
    h('h1', { tabindex: '-1', text: 'Common scam patterns in Pakistan' }),
    h('p', { class: 'hint', text: 'The examples are made up to show the warning signs. They are not quotes or accusations against anyone.' }),
    h(
      'ul',
      { class: 'guide-list' },
      patterns.map((pattern) =>
        h(
          'li',
          { class: 'card' },
          h('p', { class: 'guide-kicker', text: pattern.category }),
          h('h2', { text: pattern.title }),
          h('p', { text: pattern.summary }),
          h('blockquote', { text: pattern.example }),
          h('h3', { text: 'How to check' }),
          h('ul', {}, pattern.tips.map((tip) => h('li', { text: tip }))),
          pattern.caveat ? h('p', { class: 'hint', text: pattern.caveat }) : null,
          h('p', { class: 'check-links' }, pattern.refs.map((source) => externalLink(source.title, source.url))),
        ),
      ),
    ),
  );
}

export function renderScholarships(guides: readonly ScholarshipGuide[]): HTMLElement {
  return h(
    'div',
    {},
    h('h1', { tabindex: '-1', text: 'How to verify a real scholarship' }),
    h('p', {
      class: 'lead',
      text: 'Start at the official programme, find the same call and deadline, use the application route it names, and use the contact details it publishes.',
    }),
    h(
      'ul',
      { class: 'guide-list' },
      guides.map((guide) =>
        h(
          'li',
          { class: 'card' },
          h('p', { class: 'guide-kicker', text: guide.country }),
          h('h2', { text: guide.name }),
          h('p', { text: guide.description }),
          h('p', { text: guide.steps }),
          h('p', { class: 'domain-chips' }, h('strong', { text: 'Official domain: ' }), h('code', { text: guide.domain })),
          h('p', { class: 'check-links' }, externalLink('Official page', guide.url), guide.links.map((link) => externalLink(link.label, link.url))),
        ),
      ),
    ),
  );
}

export function renderReporting(routes: readonly ReportingRoute[]): HTMLElement {
  return h(
    'div',
    {},
    h('h1', { tabindex: '-1', text: 'Report a scam' }),
    h('p', {
      class: 'lead',
      text: 'Stop replying and do not pay anything more. Save screenshots, numbers, links and receipts. If money or passwords were shared, call your bank or wallet through its official helpline first.',
    }),
    h(
      'ul',
      { class: 'guide-list' },
      routes.map((route) =>
        h(
          'li',
          { class: 'card' },
          h('h2', { text: route.name }),
          h('p', { text: route.useFor }),
          h('p', {}, route.href ? externalLink(route.linkLabel, route.href) : route.linkLabel),
        ),
      ),
    ),
    h('p', { class: 'hint', text: 'Contact details change. Check them on the official site before sending sensitive information.' }),
  );
}

function renderTable(table: MetricTable): HTMLElement {
  return h(
    'div',
    { class: 'table-scroll' },
    h(
      'table',
      { class: 'breakdown-table' },
      h('caption', { text: table.caption }),
      h('thead', {}, h('tr', {}, table.headings.map((text) => h('th', { scope: 'col', text })))),
      h(
        'tbody',
        {},
        table.rows.map(([first, ...rest]) => h('tr', {}, h('th', { scope: 'row', text: first }), rest.map((text) => h('td', { text })))),
      ),
    ),
  );
}

export function renderAccuracy(accuracy: Accuracy): HTMLElement {
  return h(
    'div',
    {},
    h('h1', { tabindex: '-1', text: 'How well it works' }),
    h('p', { class: 'lead', text: accuracy.summary }),
    accuracy.tables.map(renderTable),
    accuracy.failures.length
      ? h('section', {}, h('h2', { text: 'Messages it got wrong' }), h('ul', {}, accuracy.failures.map((text) => h('li', { text }))))
      : null,
  );
}
