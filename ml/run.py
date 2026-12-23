"""One command for each stage, once messages are added and labelled.

    python run.py status   how far you are
    python run.py train    prepare, freeze the test set (first time), train, export
    python run.py final    measure on the test set ONCE, then write the model card
    python run.py card     rewrite the model card after adding failure reasons
"""

import argparse

import common
import evaluate
import export
import model_card
import prepare
import split
import train


def status() -> str:
    store = common.RAW / "messages.csv"
    messages = len(common.read_csv(store)) if store.exists() else 0
    lines = [f"Messages collected: {messages} (need {split.MIN_MESSAGES})"]
    for name in ("labels_a.csv", "labels_b.csv"):
        path = common.RAW / name
        labels = common.read_csv(path)["label"].str.strip().str.lower() if path.exists() else []
        lines.append(f"{name}: {sum(label != '' for label in labels)} labelled, {sum(label == 'scam' for label in labels)} scam (need 200)")
    lines.append(f"Test set: {'frozen' if common.MANIFEST.exists() else 'not frozen yet'}")
    lines.append(f"Final measurement: {'done' if (common.SITE / 'results.json').exists() else 'not done'}")
    return "\n".join(lines)


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("stage", choices=["status", "train", "final", "card"])
    stage = parser.parse_args(argv).stage

    if stage == "status":
        print(status())
    elif stage == "train":
        if (common.SITE / "results.json").exists():
            raise SystemExit("The test set has already been measured, so the models must not change now.")
        prepare.main()
        split.main()
        train.main([])
        export.main([])
        print("Next: check the site locally, commit web/public/weights, and run 'final' only when nothing else will change.")
    elif stage == "final":
        evaluate.main()
        model_card.main()
        print("Next: write a 'reason' for each failure in web/public/results.json (see data/raw/failures.txt), then 'python run.py card'.")
    else:
        model_card.main()


if __name__ == "__main__":
    main()
