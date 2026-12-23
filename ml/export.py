"""Copies the trained files into the website, if they beat v1 on cross-validation."""

import argparse
import json
import shutil

import common

WEB_WEIGHTS = common.WEB / "public" / "weights"


def beats_v1(cv: dict) -> bool:
    """Better ranking, without catching fewer scams."""
    return cv["learned"]["pr_auc"] > cv["v1"]["pr_auc"] and cv["learned"]["recall"] >= cv["v1"]["recall"]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--force", action="store_true", help="export even if v1 does as well")
    args = parser.parse_args()

    cv = json.loads((common.MODELS / "cv.json").read_text(encoding="utf-8"))
    if not beats_v1(cv) and not args.force:
        raise SystemExit("The learned weights do not beat v1 on cross-validation, so nothing was exported.")
    WEB_WEIGHTS.mkdir(parents=True, exist_ok=True)
    for name in ("rules.json", "text-model.json"):
        shutil.copyfile(common.MODELS / name, WEB_WEIGHTS / name)
    print(f"Exported to {WEB_WEIGHTS}")


if __name__ == "__main__":
    main()
