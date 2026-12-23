"""Paths, file formats and the bridge to the site's rules, shared by the ml scripts."""

import json
import subprocess
from pathlib import Path

import pandas as pd

ML = Path(__file__).resolve().parent
WEB = ML.parent / "web"
DATA = ML / "data"
RAW = DATA / "raw"  # gitignored: unredacted messages never leave this machine
TEST_FILE = DATA / "test" / "test.csv"  # frozen; only evaluate.py reads it
MANIFEST = DATA / "test_manifest.json"
TRAIN_FILE = DATA / "train.csv"
ALL_FILE = DATA / "messages.csv"
MODELS = ML / "models"
SITE = WEB / "public"  # files here are published with the website
MODEL_CARD = ML.parent / "docs" / "model-card.md"
STATS = DATA / "stats.json"
WEIGHTS_V1 = WEB / "src" / "rules" / "weights.v1.json"

LABELS = ("scam", "genuine", "unclear")
LANGUAGES = ("en", "roman_ur", "ur")
CATEGORIES = ("scholarship", "job", "task", "visa", "other")


def read_csv(path: Path) -> pd.DataFrame:
    # utf-8-sig also reads the CSV files Excel saves; keep_default_na keeps "NA" as text.
    return pd.read_csv(path, dtype=str, encoding="utf-8-sig", keep_default_na=False)


def write_csv(frame: pd.DataFrame, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    frame.to_csv(path, index=False, encoding="utf-8")


def write_json(data: object, path: Path) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, indent=1), encoding="utf-8")


def rule_matches(texts: list[str]) -> list[list[str]]:
    """Which rule ids match each message, worked out by the site's own code."""
    done = subprocess.run(
        ["node", str(WEB / "scripts" / "rule-features.mjs")],
        input=json.dumps(texts),
        capture_output=True,
        encoding="utf-8",
        check=True,
    )
    return json.loads(done.stdout)
