# Collecting and labelling messages

Target: 500–800 messages, at least 200 of them scams. You and one other person label every message separately.

## 1. Ask permission

Send this before anyone forwards you something:

> I'm building a free tool that shows students the warning signs in scholarship, job and visa messages. Could you forward me messages like this that you have received, real or suspicious? I remove names, phone numbers, CNICs and account numbers before saving them, and I never record who sent what. Is that okay?

Never write down who a message came from.

## 2. Collect

Paste messages into `ml/data/raw/inbox.txt`, with a line before each giving its category:

```
--- job
(the whole message)

--- scholarship
(the next message)
```

Then, from `ml/`, run `python collect.py add`. It masks numbers, skips repeats, guesses the language, moves the messages into `ml/data/raw/messages.csv` (never committed) and empties the inbox. Check the `language` column now and then:

| id | text | language | category |
| --- | --- | --- | --- |
| m001 | (the message) | en, roman_ur or ur | scholarship, job, task, visa or other |

Delete people's names by hand as you paste. The script masks numbers and email names, but it cannot recognise a person's name.

Collect genuine messages too, especially ones that look suspicious: real HEC, Chevening or Fulbright emails, admission letters with a fee, real recruiter messages. Without these the false-positive rate means nothing.

## 3. Label

Run `python collect.py sheets`. It makes `labels_a.csv` and `labels_b.csv` in `ml/data/raw/`: fill in the `label` column, one file each. Running it again adds new messages and keeps your labels. In Excel, save as **CSV UTF-8** or the Urdu text is destroyed. Do not look at each other's file, and do not look at what ScamShield says about the message.

| Label | Use it when |
| --- | --- |
| scam | It asks for money, codes or documents, or promises an outcome, in a way the named organisation would not. You could explain why to a friend. |
| genuine | You can match it to the organisation's own website or published process, or it clearly asks for nothing risky. |
| unclear | You cannot tell without contacting the organisation. |

"I got money from this app, try it too" forwards are worth collecting: use the category `task`.

When the two labels differ, the message becomes `unclear`. Do not argue it into agreement.

## 4. Prepare and freeze

From `ml/`, with the virtual environment active and `npm install` done in `web/`:

```sh
python prepare.py   # redacts, removes near-duplicates, writes data/messages.csv
python split.py     # freezes 150 test messages, writes data/train.csv
```

`prepare.py` prints the labellers' agreement (Cohen's kappa). Below about 0.6, tighten the definitions above and relabel before going further.

`split.py` refuses to freeze with fewer than 500 messages or 200 scams. After it runs:

- Commit `ml/data/test_manifest.json` (fingerprints only, no text).
- Back up `ml/data/test/` somewhere private. Never open it again.

## 5. Improve, train, then measure once

1. Improve rule patterns using `data/train.csv` only.
2. `python train.py` prints cross-validation results for v1, the learned weights and the text model.
3. `python export.py` puts the trained files on the site, only if they beat v1.
4. When nothing else will change: `python evaluate.py`. It runs once.
5. Write a short `reason` for each failure in `web/public/results.json`, then fill in `docs/model-card.md`.

## The short version

From `ml/` (on Windows use `.venv\Scripts\python` in place of `python`):

| Command | When |
| --- | --- |
| `python collect.py add` | after pasting messages into the inbox |
| `python collect.py sheets` | before labelling |
| `python run.py status` | any time, to see what is left |
| `python run.py train` | when you have 500+ labelled messages |
| `python run.py final` | once, when nothing else will change |
| `python run.py card` | after writing the failure reasons |
