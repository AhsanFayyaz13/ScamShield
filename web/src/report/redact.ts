// Masks personal numbers before a report is copied and shared.
// Names cannot be found reliably by pattern, so the UI tells the user to check.

/** Urdu and Arabic digits → 0–9, so one set of patterns covers both. */
function asciiDigits(text: string): string {
  return text.replace(/[٠-٩۰-۹]/g, (digit) => String(digit.charCodeAt(0) & 0xf));
}

// Order matters: the longer, more specific formats go first.
const MASKS: readonly (readonly [RegExp, string])[] = [
  [/\bPK\d{2}(?:[ -]?[A-Z0-9]{4}){5}\b/gi, '[IBAN]'],
  [/(?<!\d)\d{5}[- ]?\d{7}[- ]?\d(?!\d)/g, '[CNIC]'],
  [/(?<!\d)(?:\+|00(?=[1-9]))\d{1,3}[- ]?(?:\d[- ]?){8,11}\d(?!\d)/g, '[PHONE]'],
  [/(?<!\d)(?:\d[- ]?){12,18}\d(?!\d)/g, '[CARD]'],
  [/(?<!\d)0\d{2,3}[- ]?\d{3}[- ]?\d{4}(?!\d)/g, '[PHONE]'],
  // Any other long run of digits is probably an account or wallet number.
  [/(?<!\d)\d{9,}(?!\d)/g, '[NUMBER]'],
  // Keep an email's domain (it is the useful warning sign), hide who it is.
  [/[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@(?=[a-z0-9-]+\.[a-z])/gi, '[name]@'],
];

export function redact(text: string): string {
  return MASKS.reduce((result, [pattern, mask]) => result.replace(pattern, mask), asciiDigits(text));
}
