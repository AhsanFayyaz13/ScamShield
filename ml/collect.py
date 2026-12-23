"""Makes collecting and labelling easier.

    python collect.py add     moves what you pasted into data/raw/inbox.txt into messages.csv
    python collect.py sheets  makes or updates the two labelling sheets

In the inbox, put a line starting with --- before each message, followed by its
category: "--- job". Numbers are masked straight away; delete names yourself.
"""

import argparse
import re

import pandas as pd

import common
from dedupe import alike, shingles
from redact import redact

# Common Roman Urdu words that are not also English words.
ROMAN_URDU = re.compile(r"\b(hai|hain|aap|apna|apni|karein|karain|krein|nahi|nhi|kijiye|bhejein|bhejen|liye|hoga|mein)\b", re.IGNORECASE)
MESSAGE_COLUMNS = ["id", "text", "language", "category"]
INBOX_HELP = "Paste messages below. Start each one with a line like: --- job\n"


def language_of(text: str) -> str:
    """A guess; correct it in messages.csv if it is wrong."""
    letters = [c for c in text if c.isalpha()]
    if letters and sum("\u0600" <= c <= "\u06ff" for c in letters) / len(letters) > 0.3:
        return "ur"
    return "roman_ur" if len(ROMAN_URDU.findall(text)) >= 2 else "en"


def parse_inbox(content: str) -> list[tuple[str, str]]:
    """(category, message) pairs. Anything above the first --- line is ignored."""
    messages = []
    for block in re.split(r"^---", content, flags=re.MULTILINE)[1:]:
        first, _, rest = block.partition("\n")
        category = first.strip().lower() or "other"
        if category not in common.CATEGORIES:
            raise SystemExit(f"Unknown category '{category}'. Use one of: {', '.join(common.CATEGORIES)}. Nothing was added.")
        if rest.strip():
            messages.append((category, rest.strip()))
    return messages


def add_messages(existing: pd.DataFrame, new: list[tuple[str, str]]) -> tuple[pd.DataFrame, int]:
    """The table with the new messages added, and how many were repeats."""
    seen = [shingles(text) for text in existing["text"]]
    number = max((int(i[1:]) for i in existing["id"] if re.fullmatch(r"m\d+", i)), default=0)
    rows, repeats = [], 0
    for category, message in new:
        text = redact(message)
        pieces = shingles(text)
        if any(alike(pieces, other) for other in seen):
            repeats += 1
            continue
        seen.append(pieces)
        number += 1
        rows.append({"id": f"m{number:03d}", "text": text, "language": language_of(text), "category": category})
    return pd.concat([existing, pd.DataFrame(rows, columns=MESSAGE_COLUMNS)], ignore_index=True), repeats


def labelling_sheet(messages: pd.DataFrame, old: pd.DataFrame | None) -> pd.DataFrame:
    """Every message with its label column, keeping labels already filled in."""
    done = {} if old is None else dict(zip(old["id"], old["label"]))
    return messages[["id", "text"]].assign(label=messages["id"].map(done).fillna(""))


def _write(frame: pd.DataFrame, path) -> None:
    # The BOM makes Excel show Urdu correctly.
    frame.to_csv(path, index=False, encoding="utf-8-sig")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("command", choices=["add", "sheets"])
    command = parser.parse_args().command

    common.RAW.mkdir(parents=True, exist_ok=True)
    inbox = common.RAW / "inbox.txt"
    store = common.RAW / "messages.csv"
    messages = common.read_csv(store) if store.exists() else pd.DataFrame(columns=MESSAGE_COLUMNS)

    if command == "add":
        if not inbox.exists():
            inbox.write_text(INBOX_HELP, encoding="utf-8")
        new = parse_inbox(inbox.read_text(encoding="utf-8-sig"))
        updated, repeats = add_messages(messages, new)
        _write(updated, store)
        inbox.write_text(INBOX_HELP, encoding="utf-8")
        print(f"Added {len(updated) - len(messages)}, skipped {repeats} repeats. Total: {len(updated)}.")
        if len(updated):
            print(updated["language"].value_counts().to_string())
        print(f"Paste more into {inbox}")
    else:
        for name in ("labels_a.csv", "labels_b.csv"):
            path = common.RAW / name
            sheet = labelling_sheet(messages, common.read_csv(path) if path.exists() else None)
            _write(sheet, path)
            print(f"{name}: {(sheet['label'] != '').sum()} of {len(sheet)} labelled.")


if __name__ == "__main__":
    main()
