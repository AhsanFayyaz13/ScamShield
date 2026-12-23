"""The whole pipeline on made-up messages. These numbers mean nothing about accuracy."""

import json

import pandas as pd
import pytest

import common
import export
import scoring
import text_model
from dedupe import first_of_each
from evaluate import evaluate
from prepare import prepare
from redact import redact
from split import freeze, training_rows
from train import train

CASES = json.loads((common.WEB / "tests" / "fixtures" / "redaction.json").read_text(encoding="utf-8"))
PARITY = common.WEB / "tests" / "fixtures" / "text-model-parity.json"

SCAMS = [
    "Pay the registration fee today to confirm your seat",
    "Send the OTP you received to verify your account",
    "Fees jama karwayein aur pakka visa hasil karein",
    "Deposit 5000 to activate your task account",
    "آج ہی فیس جمع کروائیں",
]
GENUINE = [
    "The application has no fee and selection is competitive",
    "Your interview is on Monday at the department office",
    "Kal class nahi hogi, assignment Monday tak jama karwana hai",
    "Apply through the official university portal",
    "امتحان کا شیڈول ویب سائٹ پر موجود ہے",
]


def made_up(copies: int = 8) -> pd.DataFrame:
    """Each message is repeated with a different word, so groups are big enough to split."""
    words = ["alpha", "bravo", "delta", "echo", "kilo", "lima", "oscar", "tango"]
    rows = [
        {"text": f"{text} {words[i]}", "label": label, "language": "en", "category": "job"}
        for label, texts in (("scam", SCAMS), ("genuine", GENUINE))
        for text in texts
        for i in range(copies)
    ]
    return pd.DataFrame(rows).assign(id=lambda f: [f"m{i}" for i in range(len(f))])


@pytest.mark.parametrize("given, expected", CASES)
def test_redaction_matches_the_site(given, expected):
    assert redact(given) == expected


def test_near_duplicates_are_removed():
    texts = ["Pay PKR 2,500 today to confirm your scholarship seat", "pay pkr 3,700 today to confirm your scholarship seat!!", "Hello there"]
    assert first_of_each(texts) == [0, 2]


def test_disagreement_becomes_unclear():
    messages = pd.DataFrame({"id": ["1", "2"], "text": ["Call 0300-0000000 for the job", "Class is cancelled tomorrow"], "language": "en", "category": "job"})
    a = pd.DataFrame({"id": ["1", "2"], "label": ["scam", "genuine"]})
    b = pd.DataFrame({"id": ["1", "2"], "label": ["genuine", "genuine"]})
    frame, stats = prepare(messages, a, b)
    assert list(frame["label"]) == ["unclear", "genuine"]
    assert "[PHONE]" in frame["text"].iloc[0]
    assert stats["agreement"] == 0.5


def test_a_bad_label_stops_the_run():
    messages = pd.DataFrame({"id": ["1"], "text": ["x"], "language": ["en"], "category": ["job"]})
    with pytest.raises(SystemExit):
        prepare(messages, pd.DataFrame({"id": ["1"], "label": ["spam"]}), pd.DataFrame({"id": ["1"], "label": ["scam"]}))


def test_nothing_from_the_test_set_reaches_training():
    frame = made_up()
    test, manifest = freeze(frame, size=20)
    copy = test.iloc[[0]].assign(id="new-copy")
    rows = training_rows(pd.concat([frame, copy]), manifest)
    assert not set(rows["id"]) & set(test["id"])
    assert "new-copy" not in set(rows["id"])


def test_a_red_flag_never_gets_a_negative_weight():
    frame = made_up()
    matches = common.rule_matches(list(frame["text"]))
    result = train(frame, matches, max_fpr=0.05, medium_fpr=0.2, min_df=1)
    assert min(result["rules"]["weights"].values()) >= 0
    assert result["rules"]["mediumFrom"] <= result["rules"]["highFrom"]


def test_train_then_evaluate():
    frame = made_up()
    test, manifest = freeze(frame, size=20)
    rows = training_rows(frame, manifest)
    result = train(rows, common.rule_matches(list(rows["text"])), 0.05, 0.2, min_df=1)
    pipeline = text_model.new_pipeline(min_df=1).fit(rows["text"], (rows["label"] == "scam").astype(int))
    results = evaluate(test, common.rule_matches(list(test["text"])), result["rules"], pipeline, "2000-01-01", scoring.v1_scoring())
    assert results["site_version"] == "v1 hand weights"
    assert results["test_size"] == 20
    assert [m["name"] for m in results["models"]] == ["v1 hand weights", "v2 learned weights", "Text model alone"]
    assert sum(sum(row.values()) for row in results["confusion"].values()) == 20


def test_cut_off_respects_the_false_positive_limit():
    import numpy as np

    labels = np.array(["genuine"] * 4 + ["scam"])
    assert scoring.cut_off(labels, np.array([0, 10, 20, 90, 95]), 0.25) == 21


def test_export_needs_an_improvement():
    same = {"pr_auc": 0.8, "recall": 0.7}
    assert not export.beats_v1({"v1": same, "learned": same})


def test_the_site_scores_text_like_scikit_learn():
    """web/tests/model checks the same file, so both sides must agree with it."""
    texts = [f"{t}" for t in SCAMS + GENUINE]
    pipeline = text_model.new_pipeline(min_df=2).fit(texts, [1] * len(SCAMS) + [0] * len(GENUINE))
    samples = ["Pay the fee today, pay NOW", "a an fee ?", "فیس جمع کروائیں 😀 ab"]
    expected = [float(p) for p in pipeline.predict_proba(samples)[:, 1]]
    if not PARITY.exists():
        common.write_json({"model": text_model.to_json(pipeline), "samples": samples, "expected": expected}, PARITY)
    saved = json.loads(PARITY.read_text(encoding="utf-8"))
    assert saved["expected"] == pytest.approx(expected, abs=1e-6)
