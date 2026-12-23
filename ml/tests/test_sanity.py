"""Proves the ML environment installs and pytest runs. Replace once real tests exist."""

import pandas as pd
import sklearn


def test_dependencies_import_and_work():
    df = pd.DataFrame({"text": ["a", "b"], "label": [0, 1]})
    assert len(df) == 2
    assert df["label"].sum() == 1
    assert sklearn.__version__  # scikit-learn imported correctly
