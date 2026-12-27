# Claim and number audit — Recall Queue

Audit date: December 26–27, 2026. Scope: everything a judge can see or read — app copy and charts, illustrative fixtures, CSV export, screenshots, GIF captions, thumbnail, README, and the Devpost packet. Contract: [`docs/FACT_CARD.md`](docs/FACT_CARD.md).

## Method

1. **One source of truth.** Every verified number in the app lives in `src/data/facts.ts` (`FACTS`) and is formatted through `src/lib/proof.ts` (`PROOF`). Pages import those values; they do not retype them. Verified outputs are asserted in `src/lib/proof.test.ts` and `src/pages/ProofPages.test.tsx`.
2. **Literal scan.** `grep` over `src/pages/*.tsx`, `src/components/*.tsx`, `src/lib/*.ts`, `src/data/*.ts` (excluding tests) for every numeric literal outside `facts.ts`, then classification of each hit.
3. **Risk-word scan.** `grep -riE "\b(beats|best|only|proven|live|validated|guarantee|game-chang|revolution|seamless|robust|ai)\b"` over non-test source, then reading every hit in context.
4. **Asset transcription.** Thumbnail text was read from the rendered `submission/thumbnail.png`; GIF captions were read from `scripts/make-gif.mjs` and checked against the frames; screenshot captions were checked against `scripts/capture.mjs`.
5. **Packet diff.** Every figure in `submission/DEVPOST_PACKET.md` and `README.md` was checked against this table.

## 1. Verified numbers — where each one appears

| Fact (fact card) | Value | Where it appears |
| --- | --- | --- |
| Evaluation set | 1,792 held-back 2025–26 device recalls | Hero subhead, The Test (every finding, tables, chart captions, waffle grid), The Ablation (scope box), Workflow & Limits (mechanism, limits, credit card), CSV `source_note` on every row, README, packet, footer |
| Dangerous subset | 217 Class I recalls | Hero subhead, The Test (title, bars, tables, interval plot, waffle caption), The Ablation, Workflow & Limits, GIF frame 1 caption, packet |
| Queue rule | top 15% flagged for priority review | Hero, queue section label ("Queue rule: top 15% flagged for priority review"), demo quota (2 of 12), The Test Finding 4 (269 flagged, 1,523 not flagged), The Ablation, Workflow & Limits, packet |
| Blend missed | 90 | Hero "90 vs 116", detail score cards (demo only), The Test, The Ablation, Workflow & Limits, thumbnail, GIF, README, packet |
| Product-type history missed (best simple rule) | 116 | Same as above; always the named baseline |
| Blend vs product-type history | 22.4% fewer; CI 12.0–33.6% | Hero subhead, The Test (Findings 1–2, tables, plot annotation "22.4% fewer missed / CI 12.0–33.6%"), The Ablation ("What holds up"), Workflow & Limits, README, packet |
| Headline rounding | "22% fewer" | Exact headline claim in `facts.ts`, rendered as the h1 and claim box on The Test and used in the page meta description; The Test Finding 2 explains that 22.4% rounds to 22%; thumbnail; README; packet |
| Word counting alone missed | 94 | The Test (bars, tables), The Ablation (chart, tables, cards), Workflow & Limits (limit L4), README, packet |
| Blend vs word counting alone | 4.3% fewer; CI crosses zero | The Test ("Narrower comparison" box + what it does not establish), The Ablation (every card), Workflow & Limits (limit L4), GIF (not mentioned), README, packet |
| Timing | median 32 days before FDA's grade | Hero visual caption ("Verified median warning in the held-back test: 32 days before FDA's grade"), hero subhead ("about a month before"), detail card ("Verified median: 32 days"), The Test Finding 3 (strip + text), Workflow & Limits, thumbnail, packet |
| Data credit | CC0 Hugging Face copy of openFDA device recall data | Workflow & Limits credit card, footer, README, packet. **Exact URL missing from workspace — flagged as open item** |

## 2. Transparent arithmetic and counts (derived, not new facts)

| Value | Derivation | Where |
| --- | --- | --- |
| 127 / 123 / 101 not missed | 217 − 90, 217 − 94, 217 − 116 | The Test bars, tables; The Ablation table |
| 26 fewer missed | 116 − 90 | The Test annotation, The Ablation, tables |
| 4 fewer missed | 94 − 90 | The Ablation table and cards |
| 22 fewer missed (counting vs history) | 116 − 94; no percentage or CI is claimed for this pair | The Test table row "Word counting alone" → "22 fewer missed (no interval in the verified record)" |
| 269 flagged / 1,523 not flagged | 15% × 1,792 = 268.8 → 269; 1,792 − 269 = 1,523 | The Test Finding 4, waffle grid ("about 18 notices" per 1% cell), table, unit tests |
| 85% / 100% | 100 − 15; whole set | The Test table |
| 32-day window boundary | Demo filter: "32 or more days" keeps 5 notices, "Under 32 days" keeps 7 | Queue filter and tests (boundary at 32 inclusive in the upper bucket) |
| 2 of 12 flagged | Top 15% of 12 = 1.8 → 2 (ceil) — demo quota only | Hero visual, queue section, README, packet |
| 20.1% demo average past rate | Mean of the 12 demo past rates (arithmetic over fixtures, labeled "Demo queue average") | Why-flagged card |
| 45% / 25% / 30%; 4-trigger cap | Illustrative demo blend weights and count cap | Why-flagged card's "Illustrative demo weights…" note and "Demo blend score" rows, queue section subhead "Ranked by the demo blend", Workflow & Limits mechanism, README, packet |
| 68.6 = 39.6 + 18.8 + 10.2 | Demo blend score decomposition for DEMO-04 | Why-flagged card, unit tests |
| 41 / 27 / 35 / 38 / 33 days… | Demo lead-time values | Illustrative cards, GIF captions, tests; always marked illustrative |
| 102 tests, 6 files, 122 browser checks, 15 screenshots, 33 woff2 subsets, build byte sizes | Counts measured from the build and test runs | README, QA log, packet |

## 3. Evidence labels — where each class of data is labeled

| Data | Label in UI / assets |
| --- | --- |
| Verified held-back result | "Held-back test" / "verified" / "1,792 held-back 2025–26 notices" in hero subhead, The Test, The Ablation, Workflow & Limits, README, packet. The Test's evidence note reads: "Real public data, held-out test, 1,792 notices, 2025–26. Results shown here are the verified aggregate values from the project record; row-level results are not in this workspace." Its Finding 3 boundary note adds "not a promise for any single notice" and "no early-alert comparison was run". |
| Illustrative notices | `Illustrative` tag on the detail card, hero panel, and priority tickets; "· Illustrative" on every queue row and an ILLUSTRATIVE tag in the queue section head; the notice summary is captioned "Illustrative notice summary. Highlighted phrases are the counted warning words…"; `ILLUSTRATIVE - not a real recall notice` in every CSV row's `evidence_label` column and an illustrative-record sentence in `source_note`; footer "No real recall notices in the demo queue."; README; packet; GIF caption 1 ("The queue below is illustrative.") |
| Demo scoring weights | "Illustrative demo weights: 45% notice read, 25% warning-word count, 30% past Class I rate…" note and "Demo blend score" rows in the why-flagged card; queue section subhead "Ranked by the demo blend"; illustrative weights described in Workflow & Limits; README; packet |
| Demo lead times | "Lead time · Illustrative" in the detail card; "Demo lead times are illustrative." under the hero visual; "Illustrative" tag on cards; GIF captions call out demo days; README |
| Median timing summary | The Test Finding 3 boundary note: "**What this median does not say.** It is one summary of the held-back test, not a promise for any single notice. FDA notice text may have been edited after the recall… And no early-alert comparison was run…"; the strip is a median summary only, and no distribution is plotted |
| No model is running | "The queue is deterministic arithmetic" in README; "Mechanism" section describes a recorded held-back test; no "AI" label anywhere in product copy. |

## 4. Forbidden claims and honesty boundaries

| Rule | Status | Evidence |
| --- | --- | --- |
| Exact headline claim only, not strengthened | PASS | `FACTS.headlineClaim` is the exact sentence; rendered on The Test (h1 and claim box) and in the `index.html` meta description; packet; no stronger variant exists |
| Never claim "AI beats word counting" | PASS | Phrase appears only as a rejected claim: The Ablation card titled "What does not hold up" → "“The reader beats word counting”"; The Test "What it does not establish" |
| Disclose counting nearly matched the blend | PASS | The Test narrower-comparison box, The Ablation full page, Workflow & Limits L4, README, packet |
| Disclose post-recall text edits | PASS | The Test Finding 3 callout, Workflow & Limits L1, README, packet |
| Disclose no early-alert comparison was run | PASS | The Test "What it does not establish", Finding 3 callout, Workflow & Limits L2, Ablation "not what this shows", README, packet; no comparison with FDA alerts, hospital systems, or vendors exists anywhere |
| No fake FDA seal, logo, endorsement, or government branding | PASS | Wordmark is a custom three-bar queue mark; FDA is named only as the source of grades/notices and with "not endorsed by or affiliated with the FDA" (footer, Workflow credit card) |
| No invented real recalls, manufacturers, dates, outcomes | PASS | 12 fixtures use generic categories (infusion pumps, ventilators, patient monitors, dialysis machines, syringe pumps, etc.) with `DEMO-xx` IDs and no manufacturer names, dates, or patient outcomes; text is prefixed "Illustrative demo notice." |
| No patient-harm imagery or fear marketing | PASS | No imagery at all; muted danger color used for labels only |
| No claim that the queue replaces clinical judgment / regulatory review | PASS | Footer: "A person makes the call." and "It does not replace clinical judgment, regulatory review, or hospital recall procedure. It prioritizes human review."; Workflow & Limits "Human oversight is the design."; hero lede "for your morning review"; packet |
| No claim of deployment, field validation, user testing, partnerships, customer use | PASS | README and packet say "not deployed", "not field-tested", "no hospital staff have used it"; Workflow status box says "the workflow below is designed, not field-tested" |
| Not a regulatory tool, not an FDA channel, no inventory/EHR integration, no patient data | PASS | Workflow & Limits "What Recall Queue is not"; footer "No patient data."; README |
| No unverified sponsor use | PASS | No sponsor technologies are used or claimed |

### Risk-word scan results

Every hit was read in context:

- `beats` — 4 hits, all negations or rejected claims (TestPage "does not establish", AblationPage "we do not claim", Ablation card heading "What does not hold up / “The reader beats word counting”").
- `best` — 3 hits, all the fact card's own phrase "best simple rule (product-type history)".
- `only` — "word counting alone / counts … only", "demo queue only", "not only for the evaluation set"; a scoping word, not a superiority claim.
- `live` — "a live deployment would need…", "a live trial" (negated); no claim that anything is live.
- `validated` — only in "not a validated clinical or prospective prediction tool".
- `proven` — not used as a claim word in the app; the fact card's "verified" is used with its definition ("held-back test").
- `AI` — no product claim or label in app copy; the README says "No model runs in this app" and the packet's AI-use disclosure describes the build tools. (The acronym appears only in file names such as CLAIM_AUDIT.)

## 5. Asset audit

**Thumbnail** (`submission/thumbnail.png`, 1536×1024, flat editorial poster, no dashboard):

| Visible text (transcribed from the rendered file) | Allowed? |
| --- | --- |
| Recall Queue | Yes |
| Which recalls do you act on today? | Yes |
| 90 vs 116 | Yes |
| dangerous recalls missed — 22% fewer | Yes |
| 32 days before the FDA grade | Yes |

No other words, numbers, logos, seals, or marks. The wordmark glyph, paper slips, bars, and queue lines contain no text. The baseline for "90 vs 116" is **not** printed on the poster because the allowed text list has no label for it; the baseline is named in the packet caption, alt text, and the GIF, and the poster's teal (blend, shorter) and bronze (history, longer) bars follow the site's chart colors. On-screen at 320px wide, the smallest line ("22% fewer") renders at about 12px.

**GIF** (`submission/demo-queue.gif`, 1100×744, 6 frames × ~2.1 s, last frame held, loops):

| Frame caption | What the frame shows | Claim status |
| --- | --- | --- |
| "90 vs 116 Class I recalls missed out of 217. The queue below is illustrative." | Hero with labeled rows ("Recall Queue blend" / "Product-type history"), CI, illustrative note | Baseline appears as a visual label in the same frame; caption carries denominator 217 and the illustrative label |
| "Ranked queue: top 15% (2 of 12) flagged. Rank 1 shows 41 days before FDA grade." | Queue with filters, rank 1 open, 41-day badge | 2 of 12 is demo quota; 41 days is a labeled demo value (badge says "41 days before FDA grade"; detail says "Lead time · Illustrative") |
| "Click rank 2: why-flagged phrases, explanations, and 27 days before grade." | Ventilators card with numbered highlights and explanations | Demo record; frame carries ILLUSTRATIVE tag |
| "Mark reviewed: progress moves to 1 of 12 handled. Row, card, and meter update." | Rank 2 marked reviewed; progress 1 of 12 | Matches live behavior |
| "Filter to Unreviewed: 11 of 12 shown. Selection moves to the next notice." | Status=Unreviewed active; rank 3 selected | Matches live behavior |
| "Clear the filter: all 12 return. The reviewed state stays saved in this tab." | All 12 rows, review state retained | Matches live behavior |

No caption claims AI, beats counting, early-alert comparison, deployment, or hospital use.

## 6. Adversarial self-audit

Written as a skeptical judge would ask it. Each objection was tested against the built site, not just the copy.

**1. "This is a dashboard with a hackathon number stapled on."**
The decision page is a working surface: ranked listbox, filters, why-flagged card with phrase-level explanations, review states, export. The proof is not a card on a dashboard; it is two dedicated routes (The Test, The Ablation) with charts, tables, and an explicit boundaries section. *Residual risk:* the queue data is illustrative, so a judge must accept the product proof and the statistical proof as separate layers — which the app says plainly on screen.

**2. "Why should I trust 22.4%?"**
Denominator 217 Class I within 1,792 held-back 2025–26 notices appears in the same sentence as the percentage everywhere. The baseline (product-type history) is named. The CI 12.0–33.6% is drawn as an interval above zero, and all three methods are shown in the same bar chart with "ours first" ordering. *Residual risk:* the test itself is not recomputed here; the app presents the verified aggregate result and says so.

**3. "You hid the comparison you lose."**
No. Word counting alone missed 94 vs the blend's 90. The Ablation page leads with it as a top-level route, states 4.3% fewer with a CI that crosses zero, and uses a rejected-claim card ("What does not hold up: “The reader beats word counting”"). The Test also lists it under "What it does not establish."

**4. "Counting alone nearly matched you. What is the blend actually adding?"**
The Ablation's third card answers directly: the comparison does not hold up as proof the reader beats counting; what the product adds is one ranked queue with reasons, a bounded top-15% workload, and lead time before the grade. The verified test measured ranking rules, not the reader alone; the app does not claim a reader-only ablation it does not have. *Residual risk:* "what the blend still adds" is an argument with disclosure, not a new measured effect; it is labeled "What the blend still adds" and includes the sentence "On this test, most of the ranking signal could come from counting alone."

**5. "Are these fake recall cases?"**
They are fixtures and are never presented otherwise: ILLUSTRATIVE tag on every row, hero ticket, card, CSV row, and footer; notice text begins "Illustrative demo notice."; no manufacturer, real product model, date, or outcome is invented. The verified proof uses only aggregates.

**6. "What about the lead times on the cards — 41 days, 27 days?"**
Labeled "Lead time · Illustrative" and captioned "Demo lead times are illustrative" next to the verified median of 32 days. The only verified timing number is the median 32 days.

**7. "Does this beat FDA alerts or my hospital's system?"**
No claim was tested, and the app says so in three places. The only comparison is against product-type history and word counting on the same held-back notices.

**8. "FDA notice text gets edited after posting. Doesn't that break the reader?"**
Disclosed next to the median (The Test Finding 3 callout) and as limit L1. The app says a live deployment would need to archive text exactly as published. It does not claim the historical text matched day-one text.

**9. "Isn't 32 days an average that hides huge variation?"**
The app calls it a median of the held-back test, says it is not a prediction for any single notice, and explicitly does not plot a distribution because no row-level timing data exists in the workspace. It does not invent quantiles.

**10. "The demo weights 45/25/30 are made up — do they match the real test?"**
They are labeled illustrative wherever they appear and are explicitly separated from the verified test's weights, which are not claimed. The demo blend only orders the 12 fixtures.

**11. "Would a real staffer actually use this every morning?"**
The Workflow & Limits page describes the five-step morning loop and scores the workflow as designed, not field-tested. No user-testing claim is made. Prospective validation steps are listed as future work.

**12. "Is it accessible, or only on desktop?"**
Keyboard-operable listbox, focus management, live-region announcements, labeled filters, data tables for every chart, reduced-motion support, 375px and 390px checks, and horizontal scroll regions for wide tables. Gaps disclosed: no screen-reader session run, no automated contrast tool run, tablet width not captured.

## 7. Open items for Aaron before publishing

1. **Hugging Face dataset URL** — confirm the exact dataset handle/URL from the project record and insert it in the packet's Sources section and (if desired) the Workflow credit card. Do not guess a URL.
2. **Live URL** — deploy `dist/` and verify the five views, then replace the deploy-blocker note in the packet.
3. **Repository URL** — publish the local repository if the event requires it, then add the link to the packet.
4. **Packet read-through** — final approval of the packet, thumbnail, GIF, and video script.
5. **Claims to refuse if asked to add later without evidence:** "AI beats word counting", any early-alert/FDA-alert comparison, hospital deployment or pilot claims, clinical or outcome claims, invented real recalls or manufacturers, sponsor integrations, attendance/audience stats, or any percentage without its baseline.

## 8. Independent audit follow-up

One `freebuff-auditor` pass ran on the completed entry (scores before fixes: SPEC 8.0, DESIGN 7.5, CORRECTNESS 7.0, QUALITY 6.5). It re-ran tests, build, browser QA, width sweeps (320–1440px, zero overflow), contrast spot checks (6.71–8.82:1), and reviewed the packet and assets. Real defects found and fixed by the builder:

1. **Skip link changed the hash route and opened the 404 page.** Fixed with a `preventDefault` handler that focuses `#main-content`; covered by 4 new browser checks (Enter on the skip link on all four routes) and a unit test.
2. **Space on the queue listbox scrolled the page.** Enter/Space now confirm the active notice without scrolling; covered by a new browser check.
3. **Meta description paraphrased the headline** ("missed 22% fewer"). Corrected to the approved "misses 22% fewer…".
4. **Documentation overstated several checks** (skip-link target, CTAs, Enter/Space, Previous/Next wrapping, "Reset review" label, 33 vs 36 font files, two vs three tables on The Test, license attributions, gradient location, unused `FACT_REMINDER` export, duplicated not-missed arithmetic). Everything was corrected, the missing browser checks were added, the unused export was removed, and duplicated arithmetic now uses `notMissed()` and `PROOF.fewerMissedVsHistory`.
5. **Packet lacked an inline claim-audit checklist** and the audit record; both are now in `submission/DEVPOST_PACKET.md` §10–§11.

Audit suggestions not taken at freeze (design refactors with regression risk and no user-visible defect): extracting a shared `DataTable` component, a single focus-intent hook, and CSS consolidation. Audit-confirmed good: claims/number hygiene in the product, thumbnail text (exactly the five allowed strings), GIF captions and frames, illustrative labeling at point of use, assets, local commit history, and honest blocked-deploy notes.

After the fixes: `tsc --noEmit` clean, **102 tests passed**, build succeeds, **122/122 browser checks passed**, 0 console errors. The fixes change no visible pixels, so the 15 screenshots, thumbnail, and GIF remain current.
