# ScamShield v2

In-browser checker that flags warning signs in scholarship, job and visa messages for Pakistani students, in English, Roman Urdu and Urdu. This is a portfolio project: its owner must be able to explain every line, so favour clear code and explain your changes.

- Full plan and phases: `docs/PLAN.md`
- v1 spec (the 11 v1 rules, weights, safeguards, domain logic, reporting routes): `docs/scamshield-v1.pdf`

Read those files when a task needs detail; don't guess v1 behaviour.

## Non-negotiables

- Nothing the user pastes or uploads leaves the browser. No analytics on message content.
- The only allowed network call is the user-clicked domain-age (RDAP) lookup, and it sends only the domain name.
- Never open, fetch or crawl a link the user enters. Links are parsed as text.
- The score shows risk indicators, not proof. UI text never says "safe" or "confirmed scam".
- An exact official domain never lowers the score.
- Every point in the score traces to a named rule, shown with the matched evidence.
- Examples and test fixtures are fabricated. No real people's names, phone numbers, CNICs or account numbers anywhere in the repo.

## Stack

- `web/`: TypeScript + Vite, minimal dependencies, no UI framework unless agreed. Vitest for tests. Tesseract.js for OCR (phase 4).
- `ml/`: Python 3.11+, pandas, scikit-learn, pytest.
- CI: GitHub Actions. Tests on every push; deploy `web/` to GitHub Pages from `main`; weekly link check (phase 4).

## Layout

```
web/src/rules/     12 rules (11 from v1 + easy-money), patterns per language, normalise.ts, score.ts
web/src/model/     loads weight JSON, scores text (phase 3)
web/src/domain/    link and domain checks
web/src/ocr/       Tesseract.js wrapper (phase 4)
web/src/report/    builds the report as plain data: checklist, next steps, examples, copy
web/src/ui/        checker page, report, educational views (drawing only, no logic)
web/public/weights/  JSON exported from ml/ (phase 3)
web/tests/
ml/data/           labelled, redacted messages (raw/ is gitignored)
ml/train.py, ml/evaluate.py, ml/export.py
docs/              plan, v1 spec, model card, labelling guide
.github/workflows/
```

## Commands (once scaffolded)

- Site: `cd web`, then `npm install`, `npm run dev`, `npm test`, `npm run build`
- ML: `cd ml`, then `python -m venv .venv`, `pip install -r requirements.txt`, `pytest`

## Detection design

- Each rule returns `{ id, matched, evidence }` and has patterns for `en`, `roman_ur` and `ur`. Each evidence item is `{ text, matchStart, matchEnd }`: a snippet plus the position of the matched part, so the report can highlight it.
- Safeguards from v1: negation ("never share your OTP" is not an OTP request), each rule counts once, educational/warning context is not scored as an offer, very short or link-only input gets a "limited context" warning.
- Normalise before matching: lowercase, collapse repeated letters, map Roman Urdu spelling variants through a table in `web/src/rules/normalise.ts`.
- v2 adds `easy-money` ("I got money from this app, try it too" and share-to-claim chains), hand-picked weight 20.
- Phases 1–2: v1 weights from `web/src/rules/weights.v1.json`; bands Low 0–14, Medium 15–39, High 40–100, score capped at 100.
- Phase 3+: rule weights and intercept come from `ml/export.py` into `web/public/weights/rules.json`; score = 100 × sigmoid(b + Σ wᵢxᵢ). The text model (character 3–5-gram TF-IDF + logistic regression) exports to `web/public/weights/text-model.json`. Its score is shown separately and never merged into the rule score.

## Data rules (ml/)

- `ml/data/raw/` is gitignored. Never commit raw messages.
- Redact names, phone numbers, CNICs, account and card numbers before a message enters `ml/data/`.
- Remove near-duplicates before splitting.
- `ml/data/test/` is frozen once created. Only `evaluate.py` reads it. Never use it for training, tuning or choosing thresholds.
- Numbers shown on the site come only from `evaluate.py` output (`results.json`), never typed by hand.

## How to work with me

- One small task at a time. For anything touching more than two files, show a plan first.
- Add or update tests with every logic change, and run them before saying a task is done.
- After each task, summarise what changed and why in 3–5 bullets, so I can review it and write the commit message myself.
- Do not commit or push unless I ask.
- When a choice has trade-offs (a library, a threshold, a structure), stop and give me the options in a few lines.
- Prefer readable code to clever code. Comment the why, not the what.

## Current phase

Phase 2, Build the data (weeks 3–5): collect 500–800 own labelled Pakistani messages (at least 200 scams), label each twice independently (scam / genuine / unclear), tag language and category, redact, de-duplicate, and freeze a stratified 150-message test set before any tuning.
Gate to leave phase 2: the test set is frozen and has never been used for tuning.
Phase 1 (own the code) is done: every v1 behaviour in `docs/scamshield-v1.pdf` sections 5–6 is covered by a passing test, the v1 quirks are fixed, and `web/` deploys to GitHub Pages from `main`.
(Update this section when the phase changes.)
