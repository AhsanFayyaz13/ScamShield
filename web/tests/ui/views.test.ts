// @vitest-environment happy-dom

import { beforeEach, describe, expect, it } from 'vitest';
import { PATTERNS, SCHOLARSHIPS } from '../../src/report/education';
import { showView, viewFromHash } from '../../src/ui/nav';
import { mountChecker } from '../../src/ui/page';

let root: HTMLElement;
const visible = () => [...root.querySelectorAll<HTMLElement>('[data-view]')].filter((v) => !v.hidden).map((v) => v.dataset.view);

beforeEach(() => {
  root = document.createElement('main');
  document.body.replaceChildren(root);
  mountChecker(root);
});

describe('views', () => {
  it('starts on the checker', () => {
    expect(visible()).toEqual(['checker']);
  });
  it('shows one view at a time and names the page', () => {
    showView(root, 'patterns');
    expect(visible()).toEqual(['patterns']);
    expect(document.title).toContain('scam patterns');
  });
  it('reads the view from the address, falling back to the checker', () => {
    expect(viewFromHash('#visas')).toBe('visas');
    expect(viewFromHash('#nonsense')).toBe('checker');
    expect(viewFromHash('#constructor')).toBe('checker');
  });
  it('has the v1 patterns and the v2 addition, each with sources', () => {
    expect(PATTERNS).toHaveLength(10);
    for (const pattern of PATTERNS) expect(pattern.refs.every((source) => source?.url.startsWith('https://'))).toBe(true);
    expect(SCHOLARSHIPS).toHaveLength(6);
  });
  it('lets the user choose a screenshot', () => {
    expect(root.querySelector('#screenshot-input')?.getAttribute('accept')).toContain('image/png');
  });
});
