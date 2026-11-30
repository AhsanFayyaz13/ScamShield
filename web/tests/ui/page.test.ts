// @vitest-environment happy-dom
// Render tests for the checker page, in a simulated browser (happy-dom).

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { EXAMPLES } from '../../src/report/examples';
import { mountChecker } from '../../src/ui/page';

let root: HTMLElement;

beforeEach(() => {
  root = document.createElement('main');
  document.body.replaceChildren(root);
  mountChecker(root);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

const textarea = () => root.querySelector<HTMLTextAreaElement>('#message-input')!;
const report = () => root.querySelector<HTMLElement>('.report');
const submitButton = () => root.querySelector<HTMLButtonElement>('button[type="submit"]')!;

function check(text: string): void {
  textarea().value = text;
  submitButton().click();
}

function clickExample(index: number): void {
  root.querySelector<HTMLButtonElement>(`[data-example-id="${EXAMPLES[index]!.id}"]`)!.click();
}

describe('checker form', () => {
  it('has a labelled text box, a Check button and the four examples', () => {
    expect(root.querySelector('label[for="message-input"]')?.textContent).toBe('Message to check');
    expect(submitButton().textContent).toBe('Check');
    expect(root.querySelectorAll('[data-example-id]')).toHaveLength(4);
  });

  it('says the examples are made up', () => {
    expect(root.querySelector('.examples')?.textContent).toMatch(/made-up demonstrations, not real offers/);
  });

  it('shows an error and no report when the box is empty', () => {
    check('   ');
    expect(root.querySelector<HTMLElement>('#field-error')?.hidden).toBe(false);
    expect(textarea().getAttribute('aria-invalid')).toBe('true');
    expect(report()).toBeNull();
  });

  it('clears the error once a message is checked', () => {
    check('');
    check('Please pay the registration fee to confirm your seat.');
    expect(root.querySelector<HTMLElement>('#field-error')?.hidden).toBe(true);
    expect(textarea().hasAttribute('aria-invalid')).toBe(false);
  });

  it('checks on Ctrl+Enter', () => {
    textarea().value = 'Please pay the registration fee to confirm your seat.';
    textarea().dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, bubbles: true }));
    expect(report()).not.toBeNull();
  });

  it('clears the box and the report', () => {
    check('Please pay the registration fee to confirm your seat.');
    root.querySelector<HTMLButtonElement>('.form-actions .secondary')!.click();
    expect(textarea().value).toBe('');
    expect(report()).toBeNull();
  });
});

describe('examples', () => {
  it('fills the box, shows the report and tags it as a demo', () => {
    clickExample(0);
    expect(textarea().value).toBe(EXAMPLES[0]!.text);
    expect(report()?.querySelector('.example-tag')?.textContent).toBe('Demo: scam example');
    expect(report()?.querySelector('.risk-badge')?.textContent).toContain('High');
  });
});

describe('report', () => {
  beforeEach(() => clickExample(1));

  it('shows the badge, title, score and meter', () => {
    const r = report()!;
    expect(r.querySelector('.risk-badge')?.textContent).toBe('Risk level: High');
    expect(r.querySelector('h2')?.textContent).toBe('High risk indicators');
    expect(r.querySelector('.score-value')?.textContent).toBe('55');
    expect(r.querySelector('.meter-track')?.getAttribute('role')).toBe('img');
    expect(r.querySelector('.meter-track')?.getAttribute('aria-label')).toBe('Score 55 out of 100: High risk indicators');
  });

  it('lists matched rules with the matched words highlighted', () => {
    const flags = report()!.querySelectorAll('.flag');
    expect(flags.length).toBeGreaterThan(0);
    const marks = [...report()!.querySelectorAll('.flag mark')].map((m) => m.textContent);
    expect(marks.some((m) => /Deposit PKR 5,000/i.test(m ?? ''))).toBe(true);
  });

  it('shows all 11 rules in the breakdown with raw and final totals', () => {
    expect(report()!.querySelectorAll('.breakdown-table tbody tr')).toHaveLength(11);
    expect(report()!.querySelector('.breakdown-table tfoot')?.textContent).toMatch(/Raw total55Final score55/);
  });

  it('shows the checklist with working checkboxes and labels', () => {
    const items = report()!.querySelectorAll('.check-item');
    expect(items.length).toBeGreaterThanOrEqual(3);
    for (const item of items) {
      const box = item.querySelector('input[type="checkbox"]')!;
      expect(item.querySelector(`label[for="${box.id}"]`)).not.toBeNull();
    }
  });

  it('shows what to do next, starting with the High step', () => {
    const first = report()!.querySelector('.next-steps > li');
    expect(first?.classList.contains('high')).toBe(true);
    expect(first?.textContent).toMatch(/Do not engage further/);
  });

  it('always shows the disclaimer', () => {
    expect(report()!.querySelector('.disclaimer')?.textContent).toMatch(/risk indicators, not proof/);
  });

  it('announces the result and moves focus to the report title', () => {
    expect(root.querySelector('[role="status"]')?.textContent).toMatch(/^Report ready\. High risk indicators: score 55/);
    expect(document.activeElement?.id).toBe('report-title');
  });

  it('opens external links in a new tab without passing the page along', () => {
    const external = report()!.querySelectorAll('a[target="_blank"]');
    expect(external.length).toBeGreaterThan(0);
    for (const link of external) {
      expect(link.getAttribute('rel')).toBe('noopener noreferrer');
      expect(link.textContent).toContain('(opens in a new tab)');
    }
  });
});

describe('website and email check', () => {
  it('shows each address with its full hostname and status', () => {
    check('Apply at https://hec.gov.pk.scholarship-award.com before Friday.');
    const site = report()?.querySelector('.site');
    expect(site?.querySelector('.site-host')?.textContent).toBe('hec.gov.pk.scholarship-award.com');
    expect(site?.querySelector('.site-status')?.textContent).toBe('Lookalike or unsafe pattern');
    expect(site?.textContent).toMatch(/actually scholarship-award\.com/);
  });
  it('is left out when the message has no links or emails', () => {
    check('This is an ordinary message about a seminar next week.');
    expect(report()?.querySelector('.site-card')).toBeNull();
  });
});

describe('visa directory', () => {
  it('lists the 12 destinations with the date checked', () => {
    const section = root.querySelector('.visa-directory')!;
    expect(section.querySelectorAll('.visa-card')).toHaveLength(12);
    expect(section.textContent).toMatch(/checked on 7 November 2026/);
    expect(section.textContent).toMatch(/cannot decide or guarantee a visa/);
  });
  it('gives each destination its official links and recognised domains', () => {
    const uk = root.querySelector('.visa-card')!;
    expect(uk.querySelector('summary')?.textContent).toBe('United Kingdom');
    const hrefs = [...uk.querySelectorAll('a')].map((a) => a.getAttribute('href'));
    expect(hrefs).toContain('https://www.gov.uk/apply-to-come-to-the-uk');
    expect(uk.querySelectorAll('.domain-chips code').length).toBeGreaterThan(0);
  });
  it('shows a caveat instead of a link where no operator is verified', () => {
    const uae = [...root.querySelectorAll('.visa-card')].find((c) => c.querySelector('summary')?.textContent === 'United Arab Emirates')!;
    expect(uae.textContent).toMatch(/No Pakistan-based visa-centre operator verified/);
  });
});

describe('limited context and no flags', () => {
  it('shows the limited-context warning for a link on its own', () => {
    check('https://usefp.org');
    expect(report()?.querySelector('.context-warning')?.textContent).toMatch(/Limited context/);
  });
  it('shows the "no flags" note when nothing matched', () => {
    check('This is an ordinary message about a seminar next week.');
    expect(report()?.querySelector('.no-flags')?.textContent).toMatch(/No listed red flags matched/);
    expect(report()?.querySelector('.flag-list')).toBeNull();
  });
});

describe('safety of the page itself', () => {
  it('shows pasted HTML as text and never runs it', () => {
    // The HTML sits right after the match, so it lands inside the evidence snippet.
    check('Please pay the registration fee <b>now</b> <img src=x onerror=alert(1)>');
    expect(report()?.querySelector('img, b')).toBeNull();
    expect(report()?.querySelector('.flag q')?.textContent).toContain('<b>now</b> <img');
  });

  it('never calls fetch while checking', () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal('fetch', fetchSpy);
    for (let i = 0; i < EXAMPLES.length; i += 1) clickExample(i);
    check('Apply at https://hec.gov.pk.scholarship-award.example and https://bit.ly/abc today.');
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it('never says "safe" or "confirmed scam" on the page', () => {
    const messages = [...EXAMPLES.map((e) => e.text), 'This is an ordinary message about a seminar next week.', 'hello'];
    for (const message of messages) {
      check(message);
      expect(root.textContent, message).not.toMatch(/\bsafe\b|\bsafely\b|confirmed scam/i);
    }
  });
});
