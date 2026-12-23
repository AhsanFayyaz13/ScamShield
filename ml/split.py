"""Freezes the test set once, then writes the training file from everything else.

First run: picks 150 messages (stratified by label and language), saves them to
data/test/test.csv and records their fingerprints. Later runs never touch the
test file; they only rebuild data/train.csv, leaving out anything that is in it.
"""

import json

import pandas as pd
from sklearn.model_selection import train_test_split

import common
from dedupe import alike, shingles

TEST_SIZE = 150
MIN_MESSAGES = 500  # the plan's floor; freezing a test set from less wastes it
SEED = 42


def freeze(frame: pd.DataFrame, size: int = TEST_SIZE) -> tuple[pd.DataFrame, dict]:
    """The test rows and the manifest describing them. "unclear" is never tested on."""
    usable = frame[frame["label"] != "unclear"]
    strata = usable["label"] + "|" + usable["language"]
    # A group of one cannot be split, so fall back to the label alone.
    if strata.value_counts().min() < 2:
        strata = usable["label"]
    _, test = train_test_split(usable, test_size=size, stratify=strata, random_state=SEED)
    manifest = {"ids": sorted(test["id"]), "shingles": [sorted(shingles(text)) for text in test["text"]]}
    return test, manifest


def training_rows(frame: pd.DataFrame, manifest: dict) -> pd.DataFrame:
    """Everything that is not in the test set, or a near-copy of something in it."""
    ids = set(manifest["ids"])
    tested = [set(s) for s in manifest["shingles"]]
    leaked = frame["text"].map(lambda text: any(alike(shingles(text), seen) for seen in tested))
    return frame[~frame["id"].isin(ids) & ~leaked.astype(bool)]


def main() -> None:
    frame = common.read_csv(common.ALL_FILE)
    if common.MANIFEST.exists():
        manifest = json.loads(common.MANIFEST.read_text(encoding="utf-8"))
        print("The test set is already frozen; leaving it alone.")
    else:
        scams = int((frame["label"] == "scam").sum())
        if len(frame) < MIN_MESSAGES or scams < 200:
            raise SystemExit(f"Need at least {MIN_MESSAGES} messages with 200 scams; have {len(frame)} with {scams}.")
        test, manifest = freeze(frame)
        common.write_csv(test, common.TEST_FILE)
        common.write_json(manifest, common.MANIFEST)
        print(f"Froze {len(test)} test messages. Commit data/test/ and data/test_manifest.json now.")
    train = training_rows(frame, manifest)
    common.write_csv(train, common.TRAIN_FILE)
    print(f"Wrote {len(train)} training messages.")


if __name__ == "__main__":
    main()
