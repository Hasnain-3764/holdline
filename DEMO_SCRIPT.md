# Holdline demo script

Run time: 2–3 minutes. The product uses fictional stock and a historical public IKEA India recall notice; say this plainly at the beginning.

## Before recording

```sh
npm test
npm start
```

Open `http://localhost:3080`, then use **Reset demo** so the counter starts at two held, one review and three outside the notice. Record at 1440p if possible, with browser zoom at 100%.

## Narration and actions

1. **0:00 — the hook.** “A recall does not apply to a whole product line. It can depend on the exact model and manufacturing stamp. Holdline makes that decision at unit level, before dispatch.” Point to U01 and U02: both carry `2313`; only U01 (`E2038`) is held.
2. **0:25 — source evidence.** Click **View notice**. “Holdline keeps the manufacturer source and reviewed rule. In the live integration, Olostep retrieves the official page, caches validated evidence to protect credits, and pauses dispatch if evidence becomes stale or fails.” Close the modal.
3. **0:50 — unresolved unit.** Click **Inspect U05**. “U05 has the relevant model but no stamp. The system does not guess: it blocks dispatch while asking an operator for evidence.” Click **Test dispatch** once if you want to show the missing-information reason.
4. **1:15 — physical inspection.** Click **Show demo label**, enter `2319`, and click **Confirm stamp**. “The label is read locally where possible, then the same deterministic matching rule is re-run. No generative model decides a safety hold.” Show the toast and the changed U05 row.
5. **1:45 — outcome.** “U05 is now held and dispatch is blocked for the right reason: exact model plus exact stamp. The desk shows three held units and no unresolved inventory.” Click U05 **Test dispatch** to show the hold reason.
6. **2:05 — close the loop.** Click **Returns**. “From the same decision record, Holdline creates a supplier return manifest, reconciles a receipt idempotently, and retains the activity history.”
7. **2:25 — credibility.** “The repository includes 14 automated tests for matching, stale evidence, replays, conflicts, OCR parsing, returns and provider mocks. This prototype is single-operator and uses fictional data; the README lists the production work that remains.”

## Do not claim

- Production approval, field OCR accuracy, safety certification, customers, or savings not measured.
- A successful Cyberwave hardware test unless you complete one and capture it.
- That an item marked “outside this notice” is generally safe.

## Recording handoff

Export as MP4, upload to YouTube (unlisted), Loom, or a link-shared Drive file, and paste that URL into the Hack Days dashboard. Keep the raw recording until judging is complete.
