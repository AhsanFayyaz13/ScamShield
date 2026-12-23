"""Copies the trained files into the website.

The learned weights are copied only if they beat v1 on cross-validation. The text
model is always copied: it is shown beside the score and never changes it.
"""

import argparse
import json
import shutil

import common

def beats_v1(cv: dict) -> bool:
    """Better ranking, without catching fewer scams."""
    return cv["learned"]["pr_auc"] > cv["v1"]["pr_auc"] and cv["learned"]["recall"] >= cv["v1"]["recall"]


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--force", action="store_true", help="use the learned weights even if v1 does as well")
    args = parser.parse_args(argv)

    cv = json.loads((common.MODELS / "cv.json").read_text(encoding="utf-8"))
    weights = common.SITE / "weights"
    weights.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(common.MODELS / "text-model.json", weights / "text-model.json")
    if beats_v1(cv) or args.force:
        shutil.copyfile(common.MODELS / "rules.json", weights / "rules.json")
        print("Exported the learned weights and the text model.")
    else:
        # Remove weights from an earlier run, so the site really is back on v1.
        (weights / "rules.json").unlink(missing_ok=True)
        print("The learned weights do not beat v1, so the site keeps v1. Exported the text model.")


if __name__ == "__main__":
    main()
