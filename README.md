# Holdline

Holdline is an evidence-first product-recall operations workspace for electronics distributors. It converts manufacturer recall conditions into unit-level decisions, prevents affected stock from being dispatched, and creates an auditable return trail.

## The problem

Product recalls are rarely a simple SKU-level event. A notice can apply only to specific combinations of model and manufacturing batch. Warehouse teams need to answer one operational question quickly and safely: **can this exact unit ship?**

Holdline combines recall evidence with traceable inventory to classify each unit as held, inspection-required, or clear for the active notice.

## Product capabilities

- Recall case workspace with source evidence and reviewed rules
- Inventory search, filtering, locations and traceability fields
- Deterministic model-and-batch matching
- Inspection workflow for incomplete labels
- Dispatch decision gate with an explicit reason
- Supplier return-manifest export and activity timeline
- CSV imports, idempotent receipt reconciliation and conflict handling in the local service

## Run locally

Requires Node.js 22.13 or newer.

```sh
npm install
npm test
npm start
```

Open `http://localhost:3080`.

The production site serves a self-contained interactive workspace with synthetic inventory, so it can be evaluated without API keys. The local service adds SQLite persistence and optional provider adapters.

## Optional integrations

Copy `.env.example` to `.env.local` and add credentials only on your machine.

- `OLOSTEP_API_KEY` retrieves the manufacturer notice with validated, cache-aware evidence.
- `GEMINI_API_KEY` enables optional image-reading fallback.
- `CYBERWAVE_API_KEY` enables the compatible inspection-camera adapter.

No credentials, customer data, or personal information belong in the repository.

## Scope

The included workspace uses synthetic inventory and an historical public recall notice for demonstration. A unit marked clear is clear only for the active notice; it is not a general product-safety certification.
