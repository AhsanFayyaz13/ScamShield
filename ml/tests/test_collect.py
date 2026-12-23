"""All messages are made up."""

import pandas as pd
import pytest

from collect import MESSAGE_COLUMNS, add_messages, labelling_sheet, language_of, parse_inbox
from prepare import prepare

EMPTY = pd.DataFrame(columns=MESSAGE_COLUMNS)


def test_reads_the_inbox():
    content = "help line\n--- job\nFirst line\nsecond line\n\n---\nAnother one\n"
    assert parse_inbox(content) == [("job", "First line\nsecond line"), ("other", "Another one")]


def test_a_mistyped_category_adds_nothing():
    with pytest.raises(SystemExit):
        parse_inbox("--- jobb\ntext")


@pytest.mark.parametrize(
    "text, expected",
    [("Apply before Friday", "en"), ("Aap apni fees jama karein", "roman_ur"), ("فیس جمع کروائیں", "ur")],
)
def test_guesses_the_language(text, expected):
    assert language_of(text) == expected


def test_adding_masks_numbers_skips_repeats_and_numbers_rows():
    first, _ = add_messages(EMPTY, [("job", "Call 0300-0000000 about the clerk vacancy today")])
    both, repeats = add_messages(first, [("job", "Call 0300-0000000 about the clerk vacancy today!"), ("visa", "Visa file is ready")])
    assert list(both["id"]) == ["m001", "m002"]
    assert "[PHONE]" in both["text"][0]
    assert repeats == 1


def test_new_sheets_keep_old_labels_and_blanks_are_left_for_later():
    messages, _ = add_messages(EMPTY, [("job", "One vacancy notice"), ("job", "A totally different message")])
    old = pd.DataFrame({"id": ["m001"], "label": [" Scam "]})
    sheet = labelling_sheet(messages, old)
    assert list(sheet["label"]) == [" Scam ", ""]
    frame, _ = prepare(messages, sheet, sheet)
    assert list(frame["label"]) == ["scam"]
