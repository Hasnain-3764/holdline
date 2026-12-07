# Holdline video narration — 5 to 6 minutes

Use [Holdline-Video-Presentation.pdf](Holdline-Video-Presentation.pdf) as the visual track, then switch to the deployed app at slide 6. Speak naturally; these are talking points, not a script to recite exactly.

## 0:00–0:20 — opening

“Imagine you run an electronics warehouse. A manufacturer announces a product recall, but the notice does not say ‘remove everything.’ It applies only to particular models and manufacturing batches. Holdline turns that notice into a precise, defensible ‘do not ship.’”

## 0:20–0:55 — what is a recall

“A product recall happens when a manufacturer finds a safety or quality defect. The public notice identifies which products are affected and what customers should do. For a reseller, the urgent job is to stop exactly the affected units from leaving—not too late, and not by blocking all stock unnecessarily.”

## 0:55–1:30 — why it is difficult

“The notice is prose, while warehouse inventory is a list of physical units. Two units can look similar yet have different outcomes. If a required label is missing, a human needs a safe workflow instead of a guess.”

## 1:30–1:55 — exact-match example

“U01 and U02 both show date stamp 2313. But U01 is E2038, which is recalled for that stamp, while U02 is E2037, which is not. Matching only the product name or date would be wrong. Holdline matches the exact model and stamp pair.”

## 1:55–2:25 — solution

“Holdline covers the operational loop: retrieve the official notice, structure a reviewed rule, match inventory, resolve missing evidence through inspection, block dispatch, and create the return trail. It is not an alert inbox; it is a recall workbench.”

## 2:25–3:30 — live application

Switch to the app. “This is U05. It has the relevant E2038 model but no stamp, so it is in review. Test dispatch to show the reason. Now inspect the label, show the synthetic label, enter `2319`, and confirm it. Holdline re-runs the deterministic rule. U05 is now held, the dashboard shows three held units and zero unresolved units.”

Click U05 **Test dispatch**: “Shipping is now blocked with the exact reason.” Then open **Returns**: “The same decision record creates a supplier manifest and maintains a receipt/audit trail.”

## 3:30–4:10 — reliability

“This system must become more cautious when evidence gets worse. A stale or failed provider refresh pauses simulated dispatch. Conflicts stay in review. Repeated imports are safe. Fourteen automated tests cover matching, OCR parsing, replay and failure paths.”

## 4:10–4:45 — integrations

“Olostep retrieves official manufacturer notices with validated, cache-aware evidence. Cyberwave is the physical inspection path: a compatible camera can capture a product label, then the deterministic rule makes the safety decision. The repository clearly labels what has and has not been hardware tested.”

## 4:45–5:15 — close

“Holdline turns an unclear public announcement into a precise warehouse action: discover, decide, inspect, hold, return and prove. The demo uses fictional inventory and a historical public notice; it does not claim production certification. Thank you.”

## Recording notes

- Aim for 5:15–5:45; pause briefly on the explanatory slides.
- Reset the demo before recording. Use U05 and enter `2319`.
- Record at 1440p where possible. Keep browser zoom at 100%.
- Do not expose `.env.local`, API keys, email, or device information.
