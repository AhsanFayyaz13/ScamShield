// The checker page: builds the form and wires up events. All checking happens in
// report/ and rules/; this file only reacts to the user and swaps in the report.

import { DIRECTORY_CHECKED_LABEL, SERVICE_CENTRE_CAUTION, VISA_DESTINATIONS } from '../domain/directory';
import { lookupDomainAge } from '../domain/rdap';
import { fetchJson, type Models } from '../model/load';
import { readScreenshot } from '../ocr/ocr';
import { PATTERNS, SCHOLARSHIPS } from '../report/education';
import { EXAMPLES } from '../report/examples';
import { REPORTING_ROUTES } from '../report/reporting';
import { buildAccuracy } from '../report/accuracy';
import { buildReport } from '../report/model';
import { h } from './dom';
import { showView, viewFromHash } from './nav';
import { renderExamples, renderReport, renderVisaDirectory } from './render';
import { renderAccuracy, renderPatterns, renderReporting, renderScholarships } from './views';

/** `models` may be filled in after mounting, once the trained files have loaded. */
export function mountChecker(root: HTMLElement, models: Models = {}): void {
  const input = h('textarea', {
    id: 'message-input',
    name: 'message',
    rows: 8,
    spellcheck: 'false',
    'aria-describedby': 'input-help field-error',
  });
  const error = h('p', { id: 'field-error', class: 'field-error', hidden: true, text: 'Paste a message to check first.' });
  const clearButton = h('button', { type: 'button', class: 'button secondary', text: 'Clear' });
  const form = h(
    'form',
    { class: 'check-form', novalidate: true },
    h('label', { for: 'message-input', class: 'input-label', text: 'Message to check' }),
    input,
    h('p', {
      id: 'input-help',
      class: 'hint',
      text: 'Paste the whole message, email or link. Links are read as text and never opened. Leave out passwords, OTPs and full account numbers. Press Ctrl+Enter to check.',
    }),
    error,
    h('div', { class: 'form-actions' }, h('button', { type: 'submit', class: 'button primary', text: 'Check' }), clearButton),
  );
  const fileInput = h('input', { type: 'file', id: 'screenshot-input', accept: 'image/png,image/jpeg,image/webp' });
  const ocrStatus = h('p', { class: 'hint', 'aria-live': 'polite' });
  const screenshot = h(
    'div',
    { class: 'screenshot' },
    h('label', { for: 'screenshot-input', class: 'input-label', text: 'Or read a screenshot' }),
    fileInput,
    h('p', { class: 'hint', text: 'The image stays on your device. Reading it can take a while the first time. Correct any mistakes in the text before you press Check.' }),
    ocrStatus,
  );
  const examples = h(
    'section',
    { class: 'examples', 'aria-labelledby': 'examples-title' },
    h('h2', { id: 'examples-title', text: 'Try an example' }),
    h('p', { class: 'hint', text: 'These are made-up demonstrations, not real offers.' }),
    renderExamples(EXAMPLES),
  );
  const results = h('section', { id: 'results', class: 'results', 'aria-label': 'Risk report' });
  // Screen readers announce changes here, so the user hears that the report is ready.
  const status = h('p', { class: 'visually-hidden', role: 'status' });

  const view = (id: string, ...children: HTMLElement[]) => h('div', { 'data-view': id }, ...children);
  root.replaceChildren(
    view(
      'checker',
      h(
        'section',
        { class: 'checker', 'aria-labelledby': 'checker-title' },
        h('h1', { id: 'checker-title', tabindex: '-1', text: 'Check a scholarship, job or visa message' }),
        h('p', {
          class: 'lead',
          text: 'See which warning signs a message contains. It is checked in this browser and is not sent anywhere.',
        }),
        form,
        screenshot,
        examples,
      ),
      results,
      status,
    ),
    view('patterns', renderPatterns(PATTERNS)),
    view('scholarships', renderScholarships(SCHOLARSHIPS)),
    view('visas', renderVisaDirectory(VISA_DESTINATIONS, DIRECTORY_CHECKED_LABEL, SERVICE_CENTRE_CAUTION)),
    view('report', renderReporting(REPORTING_ROUTES)),
    view('accuracy', renderAccuracy(buildAccuracy(null))),
  );
  showView(root, viewFromHash(location.hash));
  let resultsRequested = false;
  // results.json is written only by ml/evaluate.py; it is fetched when first needed.
  function loadAccuracy(): void {
    if (resultsRequested) return;
    resultsRequested = true;
    void fetchJson('results.json').then((data) => {
      root.querySelector('[data-view="accuracy"]')?.replaceChildren(renderAccuracy(buildAccuracy(data)));
    });
  }
  if (viewFromHash(location.hash) === 'accuracy') loadAccuracy();

  window.addEventListener('hashchange', () => {
    // "#app" is the skip link, not a view.
    if (location.hash === '#app') return;
    const id = viewFromHash(location.hash);
    showView(root, id);
    if (id === 'accuracy') loadAccuracy();
    window.scrollTo({ top: 0 });
    root.querySelector<HTMLElement>(`[data-view="${id}"] h1`)?.focus();
  });

  fileInput.addEventListener('change', async () => {
    const image = fileInput.files?.[0];
    if (!image) return;
    fileInput.disabled = true;
    ocrStatus.textContent = 'Loading the text reader…';
    try {
      const text = await readScreenshot(image, (percent) => {
        ocrStatus.textContent = `Reading the screenshot… ${percent}%`;
      });
      if (text) {
        input.value = text;
        setError(false);
        input.focus();
        ocrStatus.textContent = 'Done. Check the text above against your screenshot, fix any mistakes, then press Check.';
      } else {
        ocrStatus.textContent = 'No text was found in that image. Type the message instead.';
      }
    } catch {
      ocrStatus.textContent = 'The screenshot could not be read. Type or paste the message instead.';
    } finally {
      fileInput.disabled = false;
      fileInput.value = '';
    }
  });

  let shareText = '';

  function showReport(text: string): void {
    const report = buildReport(text, models);
    shareText = report.shareText;
    results.replaceChildren(renderReport(report));
    status.textContent = report.announcement;
    results.querySelector<HTMLElement>('#report-title')?.focus();
  }

  function setError(visible: boolean): void {
    error.hidden = !visible;
    if (visible) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  }

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!input.value.trim()) {
      setError(true);
      input.focus();
      return;
    }
    setError(false);
    showReport(input.value);
  });

  input.addEventListener('input', () => {
    if (input.value.trim()) setError(false);
  });

  input.addEventListener('keydown', (event) => {
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') form.requestSubmit();
  });

  clearButton.addEventListener('click', () => {
    input.value = '';
    setError(false);
    results.replaceChildren();
    ocrStatus.textContent = '';
    input.focus();
  });

  examples.addEventListener('click', (event) => {
    const button = (event.target as Element).closest<HTMLElement>('[data-example-id]');
    const example = EXAMPLES.find((item) => item.id === button?.dataset.exampleId);
    if (!example) return;
    input.value = example.text;
    setError(false);
    showReport(example.text);
  });

  results.addEventListener('click', (event) => {
    const target = event.target as Element;
    if (target.closest('[data-action="check-another"]')) input.focus();
    if (target.closest('[data-action="copy-report"]')) void copyReport();
    const ageButton = target.closest<HTMLButtonElement>('[data-age-domain]');
    if (ageButton) void showDomainAge(ageButton);
  });

  async function copyReport(): Promise<void> {
    const note = results.querySelector<HTMLElement>('.copy-status');
    if (!note) return;
    try {
      await navigator.clipboard.writeText(shareText);
      note.textContent = 'Copied. Numbers are masked but names are not, so read it before you send it.';
    } catch {
      // Some browsers block the clipboard; show the text to copy by hand instead.
      note.replaceChildren(
        'Copying was blocked. Select the text below and copy it. Names are not masked.',
        h('textarea', { readonly: true, rows: 8, 'aria-label': 'Redacted report' }, shareText),
      );
    }
  }

  async function showDomainAge(button: HTMLButtonElement): Promise<void> {
    const output = button.parentElement?.querySelector<HTMLElement>('.age-result');
    if (!output) return;
    button.disabled = true;
    output.textContent = 'Looking up…';
    const age = await lookupDomainAge(button.dataset.ageDomain!);
    output.className = `age-result ${age.level}`;
    output.textContent = age.text;
  }
}
