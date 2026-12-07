# Hackathon submission checklist

Holdline is packaged for the Automation track. The official submission needs a public GitHub repository, short demo-video link and pitch-deck link; a deployed website is optional. [Official prize requirements](https://hackathon.homingo.co.in/prizes) should be checked again immediately before submission.

## Repository

- [ ] Run `npm test` and verify all tests pass.
- [ ] Copy `.env.example` to `.env.local` only on the demo machine and add keys there; never commit it.
- [ ] Keep `holdline.sqlite` and `.evidence/` out of Git.
- [ ] Create a public GitHub repository from this directory, then push the current branch.
- [ ] Replace the repository placeholder below after pushing.

Repository URL: `https://github.com/<your-account>/holdline`

## Required media

- [ ] Follow [DEMO_SCRIPT.md](DEMO_SCRIPT.md) and record a 2–3 minute MP4.
- [ ] Upload it to YouTube/Loom/Drive with link sharing enabled.
- [ ] Upload `Holdline-Hackathon-Pitch.pdf` to Drive or present it from a public deck link.
- [ ] Add all three URLs on the Hack Days dashboard.

## Sponsor eligibility

- [ ] **Olostep:** use a real key locally, show the evidence refresh in the video if it succeeds, then post about the project on LinkedIn or X and tag Olostep. This is required for Olostep prize consideration.
- [ ] **Cyberwave:** sign up through the Hack Days link, configure the local SDK/token/camera, then record a real capture. The code contains the adapter, but this environment does not have the Cyberwave SDK or a test camera.
- [ ] **Keploy:** star the Keploy repository and submit through the participant dashboard.

## Submission copy

**One-line pitch**

> Holdline is an evidence-first recall desk for electronics warehouses: it turns official recall notices into precise unit-level holds, dispatch blocks and return records.

**Problem**

> Product recalls are usually published as prose, while warehouse inventory is managed as units. Teams must decide quickly whether each exact model and batch can ship, even when labels or source data are incomplete.

**What we built**

> Holdline imports inventory, stores a reviewed recall rule with source evidence, deterministically classifies each unit, blocks risky dispatch, guides label review with local OCR/manual confirmation, generates return manifests and records reconciliation history. Its Olostep path retrieves and validates the official notice with credit-aware caching; its Cyberwave adapter is ready for a compatible inspection camera.

**Evidence of quality**

> Fourteen automated tests pass across matching, stale evidence, conflict handling, OCR parsing, provider mocks, import replay, dispatch gating, manifests and supplier receipts. The demo is intentionally explicit about scope: fictional inventory, one historical notice and simulated dispatch.

## Integrity check

The Hackathon terms require original work built during the edition’s build phase, public/synthetic data only, and a disclosure of tools/models used. Before submitting, ensure this repository contains only work eligible under those terms and that your README’s tool disclosure is accurate.
