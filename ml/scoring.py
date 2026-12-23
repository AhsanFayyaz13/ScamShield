"""The score arithmetic and metrics, matching web/src/rules/score.ts."""

import json
import math

import numpy as np
from sklearn.metrics import average_precision_score

import common


def v1_scoring() -> dict:
    """The hand-picked weights: v1's 11, plus the one added in v2."""
    weights = json.loads(common.WEIGHTS_V1.read_text(encoding="utf-8"))["weights"]
    return {"weights": weights, "intercept": None, "mediumFrom": 15, "highFrom": 40}


def site_scoring() -> dict:
    """What the website scores with: the exported weights if there are any, else v1."""
    exported = common.SITE / "weights" / "rules.json"
    return json.loads(exported.read_text(encoding="utf-8")) if exported.exists() else v1_scoring()


def rule_scores(matches: list[list[str]], scoring: dict) -> np.ndarray:
    scores = []
    for ids in matches:
        total = sum(scoring["weights"][rule] for rule in ids) + (scoring["intercept"] or 0)
        if scoring["intercept"] is not None:
            # floor(x + 0.5) rounds halves up, as JavaScript's Math.round does.
            total = math.floor(100 / (1 + math.exp(-total)) + 0.5)
        scores.append(min(100, total))
    return np.array(scores)


def band(score: float, scoring: dict) -> str:
    if score >= scoring["highFrom"]:
        return "High"
    return "Medium" if score >= scoring["mediumFrom"] else "Low"


def metrics(labels: np.ndarray, scores: np.ndarray, medium_from: float, high_from: float) -> dict:
    """labels: "scam" or "genuine". Recall counts Medium or High; false positives count High."""
    scam = labels == "scam"
    high = scores >= high_from
    return {
        "recall": float((scores[scam] >= medium_from).mean()),
        "false_positive_rate": float(high[~scam].mean()),
        "precision_high": float(scam[high].mean()) if high.any() else None,
        "pr_auc": float(average_precision_score(scam, scores)),
    }


def cut_off(labels: np.ndarray, scores: np.ndarray, max_rate: float) -> int:
    """The lowest score at which no more than max_rate of genuine messages reach it."""
    genuine = scores[labels == "genuine"]
    for threshold in range(1, 101):
        if (genuine >= threshold).mean() <= max_rate:
            return threshold
    return 100
