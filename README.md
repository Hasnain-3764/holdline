# Holdline

> An evidence-first recall desk for electronics warehouses: translate official notices into precise unit-level holds, dispatch blocks and return records.

**Hackathon assets:** [submission pitch deck](Holdline-Hackathon-Pitch.pdf) · [5-minute video deck](Holdline-Video-Presentation.pdf) · [video narration](VIDEO_SCRIPT.md) · [submission checklist](SUBMISSION.md)

A recall desk for a small electronics reseller. The demo uses six fictional units and one historical [IKEA India notice](https://www.ikea.com/in/en/customer-service/about-product-product-recall-pub4a713c1d/). Dispatch and supplier acknowledgements are simulated. An item outside this notice has no general safety clearance.

## Start

Open **Holdline-Demo.html** in a normal browser for a self-contained manual walkthrough. Browser storage keeps the demo in one profile if available. This file makes no automatic provider requests.

For the local app use Node.js 22.13+ with built-in SQLite (tested with 22.22.1). No npm dependencies are required. In the extracted project directory run

```sh
npm test
npm start
```

Open http://localhost:3080 in a browser on the same machine. The server runs on loopback only. The SQLite experimental warning on Node 22 is expected. Use Ctrl+C to stop. Run `node offline.mjs` after changing the frontend to rebuild the standalone file.

## Walkthrough

1. Compare U01 and U02. Both have stamp 2313. Only E2038 has that stamp in the rule. The batch starts with two held, three outside the notice and one awaiting review.
2. Choose **Inspect U05**, then **Test dispatch** to see the missing-label block. Close the dialog, inspect again and choose **Show demo label**. Confirm 2319 after checking the model. Type the stamp if using manual review.
3. U05 is now held. Test dispatch again. The reason has changed from missing information to a recall match.
4. Reimport public/sample.csv. The six existing IDs are skipped. The confirmed stamp stays in place.
5. Open **Returns**, export the CSV and verify U01, U03 and U05. Import examples/receipt.csv twice. Only U01 is returned. The second receipt changes nothing. Check Activity.
6. Reset before a separate trial. Import examples/conflict.csv to block U02 despite its previous non-match.

## Optional providers

Create .env.local from .env.example only if you have no local configuration. Add keys privately, then restart. Never commit .env.local, .evidence/ or the database. Check the workspace gear for detected capabilities.

- **Olostep** uses OLOSTEP_API_KEY. Choose View notice → Refresh via Olostep. The server requests Markdown for a fixed India URL. Concurrent requests share one scrape and successful responses are cached in memory for five minutes. No automatic retry spends additional credits. The parser validates the two clauses, dates and remedy. Changed wording, retrieval failure or live evidence older than 24 hours pauses simulated dispatch. A changed rule never automatically replaces the reviewed rule. Reset starts a separate offline scenario. Local raw responses stay in .evidence/ and the latest verified or changed extract stays in SQLite.
- **OCR** uses Tesseract with English data when installed. Otherwise a configured GEMINI_API_KEY enables image uploads to Gemini. Use synthetic crops only. Leave Gemini unset for manual entry without cloud image processing. Optional notice corroboration also requires VERIFY_WITH_GEMINI=1.
- **Cyberwave** is experimental. It requires a compatible camera, Python 3 with cyberwave and opencv-python installed, a configured account and CYBERWAVE_API_KEY. The adapter targets logitech/c920. Center a fictional label before capture. Only the central crop is passed to the reader. Capture responses must match the unit and ledger revision. No hardware test was possible in the build environment.

## Data and scope

CSV headers are unit,model,stamp,shelf or unit,sku,model,stamp,shelf. Use VARMFRONT as SKU. Only simple alphanumeric identifiers, underscores and hyphens are supported. Limit 5,000 units and 500 KB per UI import. The demo accepts 2023 week stamps or an empty field. Invalid rows cancel the import. Disputed observations are retained for review. Start a fresh demo with a corrected batch to clear a conflict.

The local service uses SQLite transactions, a unique unit key for this single notice, revision checks and an activity log. A reset replaces active inventory and starts a separate run. The standalone file has no SQLite, provider access or multi-tab protection. This is a single-operator prototype with no warehouse integration.

## Evidence and credits

Fourteen Node test cases cover all ten model/week combinations, the standalone script with a document double, in-memory HTTP handlers, persistence across restarts, receipt replay, conflicts, OCR parsing and provider mocks. The Olostep Playground returned HTTP 200 in 6.53 seconds on 7 December 2026. The fixture in tests/notice.test.js preserves the relevant paragraph. That measurement covers the Playground only. A synthetic label was read locally by Tesseract. No field accuracy, business savings or production readiness is claimed.

Built with OpenAI Codex assistance. Runtime dependencies include Node.js (MIT and bundled licenses) and SQLite (public domain). Optional tools include Tesseract (Apache 2.0), OpenCV (Apache 2.0), Cyberwave, Gemini and Olostep under their respective licenses and service terms. IKEA names and notice text are attributed to IKEA. The inventory and artwork are illustrative.

## Hackathon disclosure

This repository uses fictional inventory and a historical public manufacturer recall notice. It does not include real customer data, secrets, a claim of production readiness, or a claim that an item outside this one notice is generally safe. OpenAI Codex was used as an AI coding assistant; `pptxgenjs` is used only to generate the pitch deck. See [SUBMISSION.md](SUBMISSION.md) before publishing or submitting.
