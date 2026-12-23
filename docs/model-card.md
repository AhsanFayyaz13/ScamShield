# ScamShield model card

**Status: not yet trained or measured.** Fill the blanks from `web/public/results.json` after `ml/evaluate.py` has run. Do not type estimates.

## What it is
- 11 named rules in English, Roman Urdu and Urdu. Weights: v1 hand-picked (current), or logistic regression on the rule outputs once trained.
- A separate character 3–5-gram TF-IDF + logistic regression text model. It never changes the rule score.

## Intended use
Helping Pakistani students and job seekers notice warning signs before paying or sharing documents. It is not proof, a legal finding or a filter that blocks messages.

## Data
- Collected: _not yet_ messages (_ scams, _ genuine, _ unclear)
- Two independent labellers, Cohen's kappa: _
- Test set: _ messages, frozen on _

## Results on the test set
| Version | Scams caught | Genuine marked High | Precision at High | PR-AUC |
| --- | --- | --- | --- | --- |
| v1 hand weights | | | | |
| v2 learned weights | | | | |
| Text model alone | | | | |

By language and category: see the site's "How well it works" page.

## Known limits
- Rules only match wording they know. A scam phrased another way can score Low.
- The Roman Urdu and Urdu patterns were written from common phrasing before any data was collected.
- Screenshot reading makes mistakes, especially in Urdu script; the user has to correct the text.
- Names are not masked in the copied report.
- A small, self-collected dataset does not show how common any scam is.
