<h1 align="center">🛡️ ScamShield</h1>

<p align="center"><b>Scholarship, job and visa message checker for Pakistani students</b></p>

<p align="center">
  <img src="https://img.shields.io/badge/Status-Built%2C%20accuracy%20not%20yet%20measured-yellow?style=for-the-badge" alt="Built, accuracy not yet measured" />
</p>

An in-browser checker that flags warning signs in scholarship, job and visa messages for Pakistani students, in English, Roman Urdu and Urdu.

> ⚠️ ScamShield shows risk indicators, not proof. Always verify through official channels.

**Status:** the checker and its features are built. Accuracy is **not yet measured**: the labelled dataset is still to be collected. See [docs/PLAN.md](docs/PLAN.md).

**Live site:** https://ahsanfayyaz13.github.io/ScamShield/

![ScamShield checking a made-up scam message](docs/demo.gif)

## What it does

- Checks a pasted message, or a screenshot read in the browser, against 12 named rules and shows the matched words.
- Reads links and email domains as text and compares them with an official directory. It never opens them.
- Gives a verification checklist, Pakistan reporting routes, and a redacted copy to share.

## Privacy

Messages and screenshots never leave the browser. The one outside request is "Check domain age", which you click, and it sends only the domain name. The built site's Content Security Policy enforces this.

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
pytest          # needs `npm install` in web/ first
```

Collecting data, training and measuring: [docs/labelling.md](docs/labelling.md).

## Author

**Ahsan Fayyaz** — BSCS student at IIUI, Islamabad.
[Portfolio](https://ahsan-fayyaz-portfolio.vercel.app/) · [LinkedIn](https://www.linkedin.com/in/ahsan-fayyaz-a0a3a429a) · [GitHub](https://github.com/AhsanFayyaz13)
