# ScamShield

An in-browser checker that flags warning signs in scholarship, job and visa messages for Pakistani students, in English, Roman Urdu and Urdu.

ScamShield shows risk indicators, not proof. Always verify through official channels.

**Status:** phase 1 (rebuilding v1 in TypeScript). Under construction. See [docs/PLAN.md](docs/PLAN.md).

## Layout

- `web/`: the site (TypeScript, Vite, Vitest)
- `ml/`: dataset tools and model training (Python, pandas, scikit-learn, pytest)
- `docs/`: plan and v1 specification

## Commands

Site:

```sh
cd web
npm install
npm run dev     # local dev server
npm test        # run tests once
npm run build   # type-check and build to web/dist
```

ML:

```sh
cd ml
python -m venv .venv
# Windows: .venv\Scripts\activate   macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
pytest
```
