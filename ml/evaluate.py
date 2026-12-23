"""The one final run on the frozen test set. Writes web/public/results.json.

This is the only script that reads data/test/. It refuses to run twice: looking
at test results and then changing anything would make the numbers meaningless.
"""

import datetime
import json

import numpy as np
import pandas as pd

import common
import scoring
import text_model
import train as training

RESULTS = common.WEB / "public" / "results.json"


def group_results(test: pd.DataFrame, scores: np.ndarray, config: dict, column: str) -> dict:
    groups = {}
    for name in sorted(test[column].unique()):
        inside = (test[column] == name).to_numpy()
        scam = inside & (test["label"] == "scam").to_numpy()
        genuine = inside & (test["label"] == "genuine").to_numpy()
        groups[name] = {
            "n": int(inside.sum()),
            "recall": float((scores[scam] >= config["mediumFrom"]).mean()) if scam.any() else None,
            "false_positive_rate": float((scores[genuine] >= config["highFrom"]).mean()) if genuine.any() else None,
        }
    return groups


def evaluate(test: pd.DataFrame, matches: list[list[str]], rules: dict, pipeline, today: str) -> dict:
    labels = test["label"].to_numpy()
    v1 = scoring.v1_scoring()
    learned_scores = scoring.rule_scores(matches, rules)
    text_scores = pipeline.predict_proba(test["text"])[:, 1]
    versions = [
        ("v1 hand weights", scoring.rule_scores(matches, v1), v1["mediumFrom"], v1["highFrom"]),
        ("v2 learned weights", learned_scores, rules["mediumFrom"], rules["highFrom"]),
        ("Text model alone", text_scores, text_model.THRESHOLD, text_model.THRESHOLD),
    ]
    bands = [scoring.band(score, rules) for score in learned_scores]
    confusion = {
        label: {name: sum(1 for l, b in zip(labels, bands) if l == label and b == name) for name in ("Low", "Medium", "High")}
        for label in ("scam", "genuine")
    }
    # The five worst mistakes: missed scams with the lowest scores and
    # genuine messages with the highest.
    wrong = [
        (learned_scores[i] if labels[i] == "scam" else 100 - learned_scores[i], i)
        for i in range(len(test))
        if (labels[i] == "scam" and bands[i] == "Low") or (labels[i] == "genuine" and bands[i] == "High")
    ]
    return {
        "generated": today,
        "test_size": len(test),
        "scams": int((labels == "scam").sum()),
        "genuine": int((labels == "genuine").sum()),
        "models": [{"name": name, **scoring.metrics(labels, s, medium, high)} for name, s, medium, high in versions],
        "confusion": confusion,
        "by_language": group_results(test, learned_scores, rules, "language"),
        "by_category": group_results(test, learned_scores, rules, "category"),
        # No message text: whether to publish the dataset is still undecided.
        "failures": [
            {
                "id": test["id"].iloc[i],
                "label": labels[i],
                "band": bands[i],
                "language": test["language"].iloc[i],
                "category": test["category"].iloc[i],
                "rules": matches[i],
                "reason": "",
            }
            for _, i in sorted(wrong)[:5]
        ],
    }


def main() -> None:
    if RESULTS.exists():
        raise SystemExit(f"{RESULTS} already exists. The test set is used once.")
    rules = json.loads((common.MODELS / "rules.json").read_text(encoding="utf-8"))
    test = common.read_csv(common.TEST_FILE)
    # Refit the text model on the training file exactly as train.py did.
    data = common.read_csv(common.TRAIN_FILE)
    data = data[data["label"] != "unclear"]
    pipeline = training.text_model.new_pipeline().fit(data["text"], (data["label"] == "scam").astype(int))
    results = evaluate(test, common.rule_matches(list(test["text"])), rules, pipeline, datetime.date.today().isoformat())
    common.write_json(results, RESULTS)
    print(f"Wrote {RESULTS}. Add a short 'reason' to each failure, then commit it.")


if __name__ == "__main__":
    main()
