# ScamShield v2 — Plan

An in-browser checker that shows Pakistani students and job seekers which warning signs a scholarship, job or visa message contains, in English, Roman Urdu or Urdu, backed by published accuracy numbers.

## What changes from v1

| Area | v1 | v2 |
| --- | --- | --- |
| Ownership | Built and hosted on manus.space | Own GitHub repo, deployed on GitHub Pages |
| Scoring | 11 hand-picked weights (5–35) | Same 11 rules plus an easy-money forward rule as features, weights learned by logistic regression |
| Proof | Unit tests only | Labelled dataset, published recall, precision, false-positive rate |
| Language | English only | English, Roman Urdu, Urdu |
| Input | Pasted text | Pasted text or screenshot (in-browser OCR) |
| Second opinion | None | Character n-gram text classifier, shows the words behind its score |
| Domain age | Unclear (doc says not fetched, code parses RDAP) | "Check domain age" button, sends only the domain name |
| Visa directory | 12 countries with named vendors | Official government/embassy links, last-verified dates, weekly link check |
| Sharing | None | "Copy redacted report" |

Keep from v1: negation handling, rule deduplication, the subdomain-trick check, "official domain never lowers risk", "risk indicators, not proof".

## MVP features

1. Message checker: Low/Medium/High, 0–100 score, each matched rule with evidence highlighted.
2. Screenshot check: Tesseract.js in the browser; user corrects OCR text before checking.
3. Three-language rules with spelling normalisation.
4. Second opinion: text model score plus its top five words, shown separately.
5. Link and domain check: lookalikes, punycode, shorteners, free hosting, IP hosts, subdomain tricks, optional user-clicked domain-age lookup.
6. What to do next: checklist and Pakistan reporting routes, ordered by what matched.
7. Copy redacted report: masks CNICs, phone numbers, IBANs, card-like numbers.

## Detection approach

- Layer 1, rules as features: v1's 11 rules, each 0/1 per message, with English, Roman Urdu and Urdu patterns. Examples: fee request "registration fee jama karwayein", "fees bhej dein"; OTP "code bata dein"; urgency "aaj hi", "sirf aaj"; guarantee "pakka visa", "100% selection".
- Layer 2, learned weights: logistic regression on the 11 rule outputs. score = 100 × sigmoid(b + Σ wᵢxᵢ). Low/Medium/High cut-offs set on the validation set to a stated false-positive limit.
- Layer 3, second opinion: TF-IDF on character 3–5-grams + logistic regression, trained in Python, exported to JSON, scored in JavaScript. Shown separately; if rules and model disagree, the report says so and asks the user to verify.
- Not in the browser: transformers (small data, large download, hides reasons). Optional offline comparison only.

## Dataset and evaluation

- Goal: 500–800 own labelled Pakistani messages, at least 200 scams; 150 frozen as the test set before any tuning.
- Sources: WhatsApp forwards (with permission), student groups, public warnings (HEC, NCCIA, universities); genuine HEC/Chevening/Fulbright emails, admission letters, real recruiter messages as hard negatives.
- Public data for pre-training and sanity checks only: Roman Urdu SMS corpus (Mehmood et al., NSEC 2015, 8,449 messages, ask authors), EMSCAD (17,880 job ads, 866 fraudulent), UCI SMS Spam Collection (5,574 English SMS). Method precedent: Ayaz et al., IJCDS 2024 (1,050 Roman Urdu messages collected via a volunteer WhatsApp group).
- Labelling: two people label independently (scam / genuine / unclear); unclear kept out of the test set. Tag language and category (scholarship, job, task, visa, other).
- Privacy: ask permission; redact before saving; never record who received a scam.
- Splits: de-duplicate first; freeze a stratified 150-message test set; 5-fold cross-validation on the rest.
- Metrics on the test set: recall on scams (Medium or High), false-positive rate (genuine scored High), precision at High, PR-AUC, per-language and per-category breakdown, confusion matrix.
- Baselines: v1 hand weights; v2 learned rule weights; text model alone; optional offline multilingual transformer.
- Publish: "How well it works" page (metrics, confusion matrix, five failures with reasons) and a one-page model card.

## Scope

- In v2: checker, OCR, three-language rules, learned weights, text model, domain check, what-to-do-next, redacted copy, evaluation page.
- Later: Urdu/Roman Urdu interface text, browser extension, teacher handouts, more visa countries, offline transformer comparison.
- Not planned: opening or crawling links, accounts or server-side history, WhatsApp bot, public scam database.

## Roadmap (12 part-time weeks)

| Phase | Weeks | Work | Gate to leave |
| --- | --- | --- | --- |
| 1. Own the code | 1–2 | GitHub repo, rebuild v1 logic in TypeScript, tests in CI, deploy off Manus | All v1 behaviours covered by passing tests |
| 2. Build the data | 3–5 | Collect 500–800, label twice, de-duplicate, freeze test set | Test set frozen, never tuned on |
| 3. Train models | 6–8 | Roman Urdu and Urdu patterns, learned weights, text model in JS | v2 beats v1 on validation |
| 4. Add features | 9–10 | Screenshot OCR, domain-age check, redacted copy, trim visa list | Feature freeze, only fixes after |
| 5. Prove and ship | 11–12 | One final test-set run, results page, model card, README and demo GIF | Portfolio-ready |

Start asking for scam forwards in week 1. If time runs short, cut phase 4 extras first; never cut phase 2 or 5.

## Open decisions

- Name: keep "ScamShield" or choose a distinct one.
- Second labeller: who.
- Publish a redacted dataset, or results only.
- Which public RDAP endpoint, and whether it allows browser calls (test in phase 1).
  Tested 30 Nov 2026: rdap.org allows browser calls (`access-control-allow-origin: *`) but only redirects to the registry's own RDAP server (for .com, rdap.verisign.com), whose browser access is still unconfirmed (timed out from the test network). `.pk` has no RDAP service ("No RDAP service is available"), so .pk domains keep the PKNIC WHOIS link. Recheck the registry servers when building the button in phase 4.

## Progress on 23 December 2026

All code is written, including an added `easy-money` rule and the demo GIF. **No phase 2 data exists**, so the gates for phases 2, 3 and 5 are not met.

Left to do (commands in `docs/labelling.md`):

1. Collect and label 500+ messages with a second labeller.
2. `python run.py train`, check the site, commit `web/public/weights/`.
3. `python run.py final` once, write the failure reasons, `python run.py card`, commit the results and model card.
4. Update the "not yet measured" wording and badge in `README.md`.
5. Decide: name, second labeller, whether to publish the dataset, what to trim from the visa list, and the false-positive limits (now 5% for High, 20% for Medium).
