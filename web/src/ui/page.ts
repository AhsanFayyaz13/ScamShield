// The checker page: builds the form and wires up events. All checking happens in
// report/ and rules/; this file only reacts to the user and swaps in the report.

import { DIRECTORY_CHECKED_LABEL, SERVICE_CENTRE_CAUTION, VISA_DESTINATIONS } from '../domain/directory';
import { EXAMPLES } from '../report/examples';
import { buildReport } from '../report/model';
import { h } from './dom';
import { renderExamples, renderReport, renderVisaDirectory } from './render';

export function mountChecker(root: HTMLElement): void {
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

  root.replaceChildren(
    h(
      'section',
      { class: 'checker', 'aria-labelledby': 'checker-title' },
      h('h1', { id: 'checker-title', text: 'Check a scholarship, job or visa message' }),
      h('p', {
        class: 'lead',
        text: 'See which warning signs a message contains. It is checked in this browser and is not sent anywhere.',
      }),
      form,
      examples,
    ),
    results,
    renderVisaDirectory(VISA_DESTINATIONS, DIRECTORY_CHECKED_LABEL, SERVICE_CENTRE_CAUTION),
    status,
  );

  function showReport(text: string): void {
    const report = buildReport(text);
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
    if ((event.target as Element).closest('[data-action="check-another"]')) input.focus();
  });
}
