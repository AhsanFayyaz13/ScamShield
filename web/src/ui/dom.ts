// A tiny helper for building DOM elements without a framework.
// Text always goes in through textContent or text nodes, never innerHTML, so
// pasted text (which may contain HTML) is shown as text and can never run.

type AttrValue = string | number | boolean | null | undefined;
export type Child = Node | string | number | null | undefined | false | Child[];

/**
 * h('p', { class: 'note', text: 'Hi' }) builds <p class="note">Hi</p>.
 * `class` sets className, `text` sets textContent, `true` gives an empty attribute,
 * and false/null/undefined leave the attribute out.
 */
export function h<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  attrs: Record<string, AttrValue> = {},
  ...children: Child[]
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (value === false || value === null || value === undefined) continue;
    if (key === 'class') node.className = String(value);
    else if (key === 'text') node.textContent = String(value);
    else node.setAttribute(key, value === true ? '' : String(value));
  }
  append(node, children);
  return node;
}

function append(parent: Node, children: Child[]): void {
  for (const child of children) {
    if (child === null || child === undefined || child === false) continue;
    if (Array.isArray(child)) append(parent, child);
    else parent.appendChild(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

/** A link that opens in a new tab and says so to screen readers. */
export function externalLink(label: string, href: string, className = ''): HTMLAnchorElement {
  return h(
    'a',
    { href, target: '_blank', rel: 'noopener noreferrer', class: className || null },
    label,
    h('span', { class: 'visually-hidden', text: ' (opens in a new tab)' }),
    h('span', { 'aria-hidden': 'true', text: ' ↗' }),
  );
}
