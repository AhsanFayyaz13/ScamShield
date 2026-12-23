"""Turns the raw messages and the two labellers' files into data/messages.csv.

Reads data/raw/messages.csv (id, text, language, category) and
data/raw/labels_a.csv, labels_b.csv (id, label). Redacts, removes near-duplicates,
and reports how often the two labellers agreed. See docs/labelling.md.
"""

import pandas as pd
from sklearn.metrics import cohen_kappa_score

import common
from dedupe import first_of_each
from redact import redact


def _check(frame: pd.DataFrame, column: str, allowed: tuple[str, ...], file: str) -> None:
    bad = frame[~frame[column].isin(allowed)]
    if len(bad):
        raise SystemExit(f"{file}: {column} must be one of {allowed}. Check ids: {', '.join(bad['id'][:10])}")


def prepare(messages: pd.DataFrame, labels_a: pd.DataFrame, labels_b: pd.DataFrame) -> tuple[pd.DataFrame, dict]:
    for frame, file in ((messages, "messages.csv"), (labels_a, "labels_a.csv"), (labels_b, "labels_b.csv")):
        if frame["id"].duplicated().any():
            raise SystemExit(f"{file}: an id appears twice.")
    _check(messages, "language", common.LANGUAGES, "messages.csv")
    _check(messages, "category", common.CATEGORIES, "messages.csv")
    # Sheets are filled in by hand: tidy the labels, and leave blank ones for later.
    labels_a, labels_b = (
        f.assign(label=f["label"].str.strip().str.lower()).query("label != ''") for f in (labels_a, labels_b)
    )
    _check(labels_a, "label", common.LABELS, "labels_a.csv")
    _check(labels_b, "label", common.LABELS, "labels_b.csv")

    merged = messages.merge(labels_a[["id", "label"]], on="id").merge(labels_b[["id", "label"]], on="id", suffixes=("_a", "_b"))
    if len(merged) < len(messages):
        print(f"Skipped {len(messages) - len(merged)} messages that one or both labellers have not labelled.")

    agreed = merged["label_a"] == merged["label_b"]
    # Disagreement means the message is unclear; it is never decided by one person.
    merged["label"] = merged["label_a"].where(agreed, "unclear")
    merged["text"] = merged["text"].map(redact)
    unique = merged.iloc[first_of_each(list(merged["text"]))]

    stats = {
        "labelled": len(merged),
        "agreement": float(agreed.mean()),
        "kappa": float(cohen_kappa_score(merged["label_a"], merged["label_b"])),
        "duplicates_removed": len(merged) - len(unique),
        "counts": unique["label"].value_counts().to_dict(),
    }
    return unique[["id", "text", "label", "language", "category"]], stats


def main() -> None:
    frame, stats = prepare(*(common.read_csv(common.RAW / name) for name in ("messages.csv", "labels_a.csv", "labels_b.csv")))
    common.write_csv(frame, common.ALL_FILE)
    common.write_json(stats, common.STATS)
    print(f"Wrote {len(frame)} messages to {common.ALL_FILE}")
    for key, value in stats.items():
        print(f"  {key}: {value}")
    print("Read the file and remove any names by hand before committing it.")


if __name__ == "__main__":
    main()
