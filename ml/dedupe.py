"""Near-duplicate detection: the same forward with a different amount or an extra emoji."""

import hashlib
import re

# Two messages this alike (shared 5-character pieces / all pieces) count as one.
SIMILARITY = 0.85


def shingles(text: str) -> set[str]:
    """Hashed 5-character pieces, ignoring case, punctuation and which digits are used."""
    plain = " ".join(re.sub(r"[\W_]+", " ", re.sub(r"\d", "0", text.lower())).split())
    pieces = {plain[i : i + 5] for i in range(max(1, len(plain) - 4))}
    return {hashlib.sha1(piece.encode()).hexdigest()[:12] for piece in pieces}


def alike(a: set[str], b: set[str]) -> bool:
    return len(a & b) / len(a | b) >= SIMILARITY


def first_of_each(texts: list[str]) -> list[int]:
    """Positions to keep: the first of every group of near-duplicates."""
    kept: list[tuple[int, set[str]]] = []
    for position, text in enumerate(texts):
        new = shingles(text)
        if not any(alike(new, seen) for _, seen in kept):
            kept.append((position, new))
    return [position for position, _ in kept]
