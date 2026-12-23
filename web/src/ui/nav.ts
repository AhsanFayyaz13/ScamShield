// Shows one view at a time, chosen by the address bar's #hash.

export const VIEWS = {
  checker: 'ScamShield: Scholarship & Job Offer Checker',
  patterns: 'Common scam patterns in Pakistan | ScamShield',
  scholarships: 'How to verify a real scholarship | ScamShield',
  visas: 'Verify visa websites | ScamShield',
  report: 'Report a scam | ScamShield',
  accuracy: 'How well it works | ScamShield',
} as const;

export type ViewId = keyof typeof VIEWS;

export function viewFromHash(hash: string): ViewId {
  const id = hash.replace(/^#/, '');
  return Object.hasOwn(VIEWS, id) ? (id as ViewId) : 'checker';
}

export function showView(root: HTMLElement, id: ViewId): void {
  for (const view of root.querySelectorAll<HTMLElement>('[data-view]')) view.hidden = view.dataset.view !== id;
  for (const link of document.querySelectorAll('[data-nav]')) {
    if (link.getAttribute('data-nav') === id) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  document.title = VIEWS[id];
}
