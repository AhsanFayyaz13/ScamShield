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


def evaluate(test: pd.DataFrame, matches: list[list[str]], rules: dict, pipeline, today: str, site: dict) -> dict:
    """`rules` are the learned weights; `site` is what the website actually uses."""
    labels = test["label"].to_numpy()
    v1 = scoring.v1_scoring()
    learned_scores = scoring.rule_scores(matches, rules)
    text_scores = pipeline.predict_proba(test["text"])[:, 1]
    versions = [
        ("v1 hand weights", scoring.rule_scores(matches, v1), v1["mediumFrom"], v1["highFrom"]),
        ("v2 learned weights", learned_scores, rules["mediumFrom"], rules["highFrom"]),
        ("Text model alone", text_scores, text_model.THRESHOLD, text_model.THRESHOLD),
    ]
    site_scores = scoring.rule_scores(matches, site)
    bands = [scoring.band(score, site) for score in site_scores]
    confusion = {
        label: {name: sum(1 for l, b in zip(labels, bands) if l == label and b == name) for name in ("Low", "Medium", "High")}
        for label in ("scam", "genuine")
    }
    # The five worst mistakes: missed scams with the lowest scores and
    # genuine messages with the highest.
    wrong = [
        (site_scores[i] if labels[i] == "scam" else 100 - site_scores[i], i)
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
        "site_version": "v1 hand weights" if site["intercept"] is None else "v2 learned weights",
        "by_language": group_results(test, site_scores, site, "language"),
        "by_category": group_results(test, site_scores, site, "category"),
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
    results_file = common.SITE / "results.json"
    if results_file.exists():
        raise SystemExit(f"{results_file} already exists. The test set is used once.")
    rules = json.loads((common.MODELS / "rules.json").read_text(encoding="utf-8"))
    test = common.read_csv(common.TEST_FILE)
    # Refit the text model on the training file exactly as train.py did.
    data = common.read_csv(common.TRAIN_FILE)
    data = data[data["label"] != "unclear"]
    pipeline = training.text_model.new_pipeline().fit(data["text"], (data["label"] == "scam").astype(int))
    matches = common.rule_matches(list(test["text"]))
    results = evaluate(test, matches, rules, pipeline, datetime.date.today().isoformat(), scoring.site_scoring())
    common.write_json(results, results_file)

    # The wrong ones with their text, so you can write why. Gitignored.
    texts = dict(zip(test["id"], test["text"]))
    notes = "\n\n".join(f"{f['id']}: {f['label']} rated {f['band']}\n{texts[f['id']]}" for f in results["failures"])
    common.RAW.mkdir(parents=True, exist_ok=True)
    (common.RAW / "failures.txt").write_text(notes or "No wrong ratings.", encoding="utf-8")
    print(f"Wrote {results_file}.")


if __name__ == "__main__":
    main()
