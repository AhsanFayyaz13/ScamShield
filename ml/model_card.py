"""Writes docs/model-card.md from what the scripts measured. No number is typed by hand."""

import json

import common

CARD = """# ScamShield model card

## What it is
- 12 named rules in English, Roman Urdu and Urdu. Weights in use on the site: {version}.
- A separate character 3-5-gram TF-IDF + logistic regression text model. It never changes the rule score.

## Intended use
Helping Pakistani students and job seekers notice warning signs before paying or sharing documents. It is not proof, a legal finding or a filter that blocks messages.

## Data
- {labelled} messages labelled, {duplicates} near-duplicates removed: {scam} scams, {genuine} genuine, {unclear} unclear.
- Two independent labellers: {agreement} agreement, Cohen's kappa {kappa}.
- Test set: {test_size} messages ({test_scams} scams, {test_genuine} genuine), never used for training. Measured on {generated}.

## Results on the test set
| Version | Scams caught | Genuine marked High | High that were scams | PR-AUC |
| --- | --- | --- | --- | --- |
{models}

"Scams caught" means rated Medium or High.

## Wrong ratings
{failures}

## Known limits
- Rules only match wording they know. A scam phrased another way can score Low.
- Screenshot reading makes mistakes, especially in Urdu script; the user has to correct the text.
- Names are not masked in the copied report.
- {test_size} test messages is a small set, so each figure could easily be several points higher or lower.
- A self-collected dataset does not show how common any scam is.
"""


def _percent(value: float | None) -> str:
    return "n/a" if value is None else f"{round(value * 100)}%"


def build(results: dict, stats: dict) -> str:
    models = "\n".join(
        f"| {m['name']} | {_percent(m['recall'])} | {_percent(m['false_positive_rate'])} | {_percent(m['precision_high'])} | {m['pr_auc']:.2f} |"
        for m in results["models"]
    )
    failures = "\n".join(
        f"- A {f['label']} {f['category']} message ({f['language']}) was rated {f['band']}. {f['reason'] or 'Reason not yet written.'}"
        for f in results["failures"]
    )
    counts = stats["counts"]
    return CARD.format(
        version=results["site_version"],
        labelled=stats["labelled"],
        duplicates=stats["duplicates_removed"],
        scam=counts.get("scam", 0),
        genuine=counts.get("genuine", 0),
        unclear=counts.get("unclear", 0),
        agreement=_percent(stats["agreement"]),
        kappa=f"{stats['kappa']:.2f}",
        test_size=results["test_size"],
        test_scams=results["scams"],
        test_genuine=results["genuine"],
        generated=results["generated"],
        models=models,
        failures=failures or "None on this test set.",
    )


def main() -> None:
    results = json.loads((common.SITE / "results.json").read_text(encoding="utf-8"))
    stats = json.loads(common.STATS.read_text(encoding="utf-8"))
    common.MODEL_CARD.write_text(build(results, stats), encoding="utf-8", newline="\n")
    print(f"Wrote {common.MODEL_CARD}")


if __name__ == "__main__":
    main()
