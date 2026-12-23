"""Learns the rule weights and the text model from data/train.csv only.

Everything is judged by 5-fold cross-validation: each message is scored by a model
that did not see it. The Medium and High cut-offs are chosen on those scores.
Never reads the test set.
"""

import argparse
import json

import numpy as np
import pandas as pd
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import StratifiedKFold, cross_val_predict

import common
import scoring
import text_model

SEED = 42


def fit_rule_weights(features: pd.DataFrame, is_scam: np.ndarray) -> tuple[dict, float]:
    """Logistic regression on the 11 rule outputs, with no negative weights.

    A red flag must never lower the score, so any rule that learns a negative
    weight is set to zero and the rest are fitted again.
    """
    active = list(features.columns)
    while True:
        model = LogisticRegression(max_iter=1000).fit(features[active], is_scam)
        negative = [rule for rule, weight in zip(active, model.coef_[0]) if weight < 0]
        if not negative:
            break
        active = [rule for rule in active if rule not in negative]
    weights = {rule: 0.0 for rule in features.columns}
    weights.update({rule: round(float(w), 4) for rule, w in zip(active, model.coef_[0])})
    return weights, round(float(model.intercept_[0]), 4)


def feature_table(matches: list[list[str]], rules: list[str]) -> pd.DataFrame:
    return pd.DataFrame([[int(rule in ids) for rule in rules] for ids in matches], columns=rules)


def train(data: pd.DataFrame, matches: list[list[str]], max_fpr: float, medium_fpr: float, min_df: int = 3) -> dict:
    keep = data["label"] != "unclear"
    matches = [ids for ids, use in zip(matches, keep) if use]
    data = data[keep].reset_index(drop=True)
    labels = data["label"].to_numpy()
    is_scam = (labels == "scam").astype(int)
    v1 = scoring.v1_scoring()
    features = feature_table(matches, list(v1["weights"]))
    folds = StratifiedKFold(n_splits=5, shuffle=True, random_state=SEED)

    learned_scores = np.zeros(len(data))
    for fit_on, score_on in folds.split(features, is_scam):
        weights, intercept = fit_rule_weights(features.iloc[fit_on], is_scam[fit_on])
        fold = {"weights": weights, "intercept": intercept}
        learned_scores[score_on] = scoring.rule_scores([matches[i] for i in score_on], fold)

    high_from = scoring.cut_off(labels, learned_scores, max_fpr)
    medium_from = min(high_from, scoring.cut_off(labels, learned_scores, medium_fpr))
    weights, intercept = fit_rule_weights(features, is_scam)

    pipeline = text_model.new_pipeline(min_df)
    text_scores = cross_val_predict(pipeline, data["text"], is_scam, cv=folds, method="predict_proba")[:, 1]

    return {
        "rules": {"weights": weights, "intercept": intercept, "mediumFrom": medium_from, "highFrom": high_from},
        "text": text_model.to_json(pipeline.fit(data["text"], is_scam)),
        "cv": {
            "messages": len(data),
            "max_fpr": max_fpr,
            "medium_fpr": medium_fpr,
            "v1": scoring.metrics(labels, scoring.rule_scores(matches, v1), v1["mediumFrom"], v1["highFrom"]),
            "learned": scoring.metrics(labels, learned_scores, medium_from, high_from),
            "text": scoring.metrics(labels, text_scores, text_model.THRESHOLD, text_model.THRESHOLD),
        },
    }


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--max-fpr", type=float, default=0.05, help="genuine messages allowed to be rated High")
    parser.add_argument("--medium-fpr", type=float, default=0.20, help="genuine messages allowed Medium or High")
    args = parser.parse_args(argv)

    data = common.read_csv(common.TRAIN_FILE)
    result = train(data, common.rule_matches(list(data["text"])), args.max_fpr, args.medium_fpr)
    common.write_json(result["rules"], common.MODELS / "rules.json")
    common.write_json(result["text"], common.MODELS / "text-model.json")
    common.write_json(result["cv"], common.MODELS / "cv.json")
    print(json.dumps(result["cv"], indent=2))


if __name__ == "__main__":
    main()
