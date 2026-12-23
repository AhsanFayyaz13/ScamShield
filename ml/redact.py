"""Masks personal numbers. Mirrors web/src/report/redact.ts; both run the same test cases.

Names cannot be found reliably by pattern: remove those by hand before labelling.
"""

import re

_MASKS = [
    (r"\bPK\d{2}(?:[ -]?[A-Z0-9]{4}){5}\b", "[IBAN]"),
    (r"(?<!\d)\d{5}[- ]?\d{7}[- ]?\d(?!\d)", "[CNIC]"),
    (r"(?<!\d)(?:\+|00(?=[1-9]))\d{1,3}[- ]?(?:\d[- ]?){8,11}\d(?!\d)", "[PHONE]"),
    (r"(?<!\d)(?:\d[- ]?){12,18}\d(?!\d)", "[CARD]"),
    (r"(?<!\d)0\d{2,3}[- ]?\d{3}[- ]?\d{4}(?!\d)", "[PHONE]"),
    (r"(?<!\d)\d{9,}(?!\d)", "[NUMBER]"),
    (r"[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@(?=[a-z0-9-]+\.[a-z])", "[name]@"),
]
# re.ASCII makes \d and \b mean the same as they do in JavaScript.
_COMPILED = [(re.compile(pattern, re.IGNORECASE | re.ASCII), mask) for pattern, mask in _MASKS]
_DIGITS = str.maketrans("٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹", "0123456789" * 2)


def redact(text: str) -> str:
    text = text.translate(_DIGITS)
    for pattern, mask in _COMPILED:
        text = pattern.sub(mask, text)
    return text
