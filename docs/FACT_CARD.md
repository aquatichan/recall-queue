# Verified fact card (locked)

This file is the contract for every number and claim in the app, screenshots, thumbnail, GIF, README, and Devpost packet. Source: the verified project record supplied with the build prompt. The workspace contained **no row-level data, results files, or source documents** when this build started, so every number below comes from the fact card and nothing else was used to replace it.

## The proven sentence

> Recall Queue ranks medical-device recall notices for a hospital staffer's morning review and misses 22.4% fewer Class I recalls than product-type history—90 versus 116 missed among 217 Class I recalls in 1,792 held-back notices—with a median warning 32 days before FDA's grade.

## Headline claim (exact wording allowed)

> "Reading the notice misses 22% fewer dangerous recalls than going by product type, about a month before FDA's grade."

Do not strengthen it. Always name the baseline (product-type history) next to the percentage.

## Numbers

| Fact | Value | Notes |
| --- | --- | --- |
| Evaluation set | 1,792 held-back device recalls, 2025–26 | Held-out test set |
| Dangerous subset | 217 Class I recalls | Denominator for missed counts |
| Queue rule | Flag the top 15% for priority review | 15% of 1,792 = 268.8 → 269 notices (transparent arithmetic, rounded) |
| Blend (notice reader + word counting + past rates) | 90 Class I missed | 217 − 90 = 127 not missed |
| Word counting alone | 94 Class I missed | 217 − 94 = 123 not missed |
| Product-type history (best simple rule) | 116 Class I missed | 217 − 116 = 101 not missed |
| Blend vs product-type history | 22.4% fewer missed; CI 12.0–33.6% | (116 − 90) / 116 = 22.41%; 116 − 90 = 26 fewer |
| Counting alone vs product-type history | 94 vs 116 missed | Counts only; no CI in the fact card, so no percentage is claimed |
| Blend vs word counting alone | 4.3% fewer missed; CI crosses zero | (94 − 90) / 94 = 4.26%; "ours first" ordering: 90 vs 94 |
| Timing | Median 32 days warning before FDA's grade | Median summary only; no distribution data in workspace |
| Data credit | CC0 Hugging Face copy of openFDA device recall data | Exact dataset URL/handle must be confirmed from the project record before submission |

## Evidence labels

- **Verified held-out result:** 90 vs 116 of 217, CI 12.0–33.6%, 1,792 held-back notices, 2025–26. Real public data, held-out test; aggregate only in this workspace. It is a historical backtest, not a prediction about today and not clinical validation.
- **Illustrative:** the 12 notices in Today's Queue, their categories, summaries, signals, reader scores, word-count signals, past Class I rates, lead times, scores, and statuses are demo fixtures. Every one is visibly labeled "Illustrative" in the UI and in the CSV export. None is a real recall notice.
- **Demo scoring arithmetic:** the demo queue uses `blend = 0.45 × reader score + 0.25 × word-count score + 0.30 × past Class I rate` and `word-count score = min(100, triggers / 4 × 100)`. These weights are illustrative and order only the demo queue. They are **not** claimed to be the weights of the verified test.

## Forbidden claims and honesty boundaries

- Never claim "AI beats word counting." Counting alone missed 94 vs the blend's 90; the CI crosses zero. Disclose the ablation confidently.
- Disclose that FDA notice text may have been edited after the recall, so historical text may not perfectly match what staff saw on day one.
- Disclose that no early-alert comparison was run. Do not claim superiority to FDA alerts, hospital systems, or commercial recall platforms.
- No fake FDA seal, logo, endorsement, or government branding. No patient-harm imagery or fear-based marketing.
- Do not invent real recall notices, device names, manufacturers, dates, or patient outcomes. Illustrative records use generic product categories and demo text only.
- Do not imply the queue replaces clinical judgment, regulatory review, or hospital recall procedure. It prioritizes human review.
- Do not imply deployment, clinical validation, field validation, user testing, partnerships, or customer use.
- Do not claim a running AI model in this demo. The demo queue is rule-based arithmetic on illustrative records; the verified aggregate result is displayed as recorded evidence.

## Conflicts found in workspace

None: the workspace had no data files at build start, so there was nothing to conflict with. If a results file is added later and differs, stop, report the conflict, and keep this fact card until Aaron/Muse resolves it.
