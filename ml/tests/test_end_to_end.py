"""A full rehearsal, from labelled sheets to the model card, on made-up data in a
temporary folder. The numbers it produces mean nothing about accuracy."""

import json
import random

import pandas as pd
import pytest

import common
import run

SCAM = ["pay the registration fee today", "send your OTP to verify", "fees jama karwayein pakka visa", "آج ہی فیس جمع کروائیں"]
GENUINE = ["there is no fee to apply", "interview is at the department office", "kal class nahi hogi", "امتحان کا شیڈول ویب سائٹ پر ہے"]


def filler(rng: random.Random) -> str:
    """Random letters, so no two messages look like near-duplicates."""
    return " ".join("".join(rng.choice("bcdfghjklmnpqrstvwxz") for _ in range(7)) for _ in range(12))


@pytest.fixture
def project(tmp_path, monkeypatch):
    data = tmp_path / "data"
    for name, path in {
        "DATA": data,
        "RAW": data / "raw",
        "TEST_FILE": data / "test" / "test.csv",
        "MANIFEST": data / "test_manifest.json",
        "TRAIN_FILE": data / "train.csv",
        "ALL_FILE": data / "messages.csv",
        "STATS": data / "stats.json",
        "MODELS": tmp_path / "models",
        "SITE": tmp_path / "site",
        "MODEL_CARD": tmp_path / "model-card.md",
    }.items():
        monkeypatch.setattr(common, name, path)

    rng = random.Random(1)
    rows = [
        {"id": f"m{i:03d}", "text": f"{rng.choice(SCAM if i % 2 else GENUINE)} {filler(rng)}", "language": "en", "category": "job"}
        for i in range(520)
    ]
    common.write_csv(pd.DataFrame(rows), common.RAW / "messages.csv")
    labels = pd.DataFrame({"id": [r["id"] for r in rows], "label": ["scam" if i % 2 else "genuine" for i in range(520)]})
    common.write_csv(labels, common.RAW / "labels_a.csv")
    common.write_csv(labels, common.RAW / "labels_b.csv")


def test_from_labels_to_model_card(project):
    run.main(["train"])
    assert (common.SITE / "weights" / "text-model.json").exists()
    assert len(common.read_csv(common.TEST_FILE)) == 150

    run.main(["final"])
    results = json.loads((common.SITE / "results.json").read_text(encoding="utf-8"))
    assert results["test_size"] == 150
    card = common.MODEL_CARD.read_text(encoding="utf-8")
    assert "520 messages labelled" in card and "{" not in card

    # Neither the measurement nor the models can be redone afterwards.
    for stage in ("final", "train"):
        with pytest.raises(SystemExit):
            run.main([stage])
