---
target: Drafts screen
total_score: 26
max_score: 40
na_heuristics: 
p0_count: 0
p1_count: 3
target_identity: "file:/home/anni/Desktop/cold-mailer/apps/web/app/(flow)/review/page.tsx"
target_fingerprint: "sha256:ab432c198b207e4f6acdcb99d8751198606d254037dacb30f4702dde111625b0"
target_path: /home/anni/Desktop/cold-mailer/apps/web/app/(flow)/review/page.tsx
timestamp: 2026-12-07T06-47-39Z
slug: app-flow-review-page-tsx
closed: true
---
# Critique: Drafts screen
Method: DEGRADED single-context (sub-agents not authorised this session). Screens inspected at 1280px and 390px via headless Chromium; detector: 0 findings.

Score 26/40 (Acceptable, 65%). H1 3, H2 3, H3 2, H4 3, H5 2, H6 3, H7 3, H8 2, H9 3, H10 2.

## Priority issues
- [P1] Generated email leaks app labels to the founder ("Fintech, which you said you want"). Fix the common-ground line in compose-svc template to use founder-facing phrasing. -> clarify
- [P1] Every new draft fails its own deliverability checks (no opt-out in template; default resume attachment trips attachment check), starting at 75/100. -> harden
- [P1] Primary actions (Send, Schedule, Save) ~1700px down; preview duplicates the editor. Two-column at >=1024px, sticky action bar, Templates as a disclosure. -> layout, distill
- [P2] Rewrite replaces edits with no confirmation or undo; Tone select detached from Rewrite. -> harden
- [P2] Mobile: stepper clipped after step 3, people list pushes editor down, Send button stranded alone. -> adapt

## Minor
Textarea clips the signature (12 rows); disabled template controls when none exist; shortcut hint shown on touch; autosave note far from the field.
