# Devpost submission packet — Recall Queue

> **Status: ready for Aaron's review. Nothing has been submitted, uploaded, deployed, or published.** Items only Aaron can finish are marked **BLOCKED** or **AARON**. Everything else is verified against the local production build (`docs/QA_LOG.md`, `docs/CLAIM_AUDIT.md`).

---

## 1. Project basics

| Field | Entry |
| --- | --- |
| **Project title** | Recall Queue |
| **Tagline** | Which recalls do you act on today? |
| **One-line pitch** | Recall Queue ranks medical-device recall notices for a hospital staffer's morning review — missing 22% fewer dangerous recalls than going by product type, with a median 32-day warning before FDA's grade. |
| **Exact headline claim (approved wording, do not strengthen)** | "Reading the notice misses 22% fewer dangerous recalls than going by product type, about a month before FDA's grade." |
| **~50-word pitch (45 words)** | Recall Queue ranks medical-device recall notices for a hospital staffer's morning review. In a held-back test on 1,792 notices, flagging the top 15% missed 90 of 217 Class I recalls versus 116 for product-type history — 22.4% fewer — with a median 32-day warning before FDA's grade. |
| **Live demo URL** | **BLOCKED — not deployed.** Local production build is ready in `dist/` (see §8). |
| **Repository URL** | **BLOCKED — not published.** Local path: `/Users/aaronqin/.config/freebuff-desktop/local-projects/ba9917d7-3704-4a51-bade-901a1841a1c4` (local git history only; nothing pushed). |
| **Video URL** | **AARON — not recorded.** Timed script in [`submission/VIDEO_SCRIPT.md`](VIDEO_SCRIPT.md). The GIF carries motion proof. |
| **Thumbnail** | `submission/thumbnail.png` — 1536×1024 |
| **GIF** | `submission/demo-queue.gif` — 1100×744, ~828 KB, loops |
| **Screenshots** | 15 files in `submission/screenshots/` (see §6) |
| **Tests at freeze** | 102 unit/integration tests in 6 files passed; 122/122 browser checks passed; `tsc --noEmit` clean; production build succeeds |
| **Event / deadline** | Deadline December 27, 2026, 11:00 am America/Chicago; packet frozen the night of December 26 |

---

## 2. Long description (paste-ready)

### Inspiration / the decision

A biomedical or clinical engineering staffer starts the morning with a tray of recall notices. Some are routine. A few are Class I — the FDA's most serious class, where a device may cause serious injury or death. Reading each notice in arrival order is slow, and judging by product type alone misses too many dangerous recalls. So the recurring decision is not "what does this notice say?" It is: **which notices belong at the top of today's queue, why were they flagged, and how much warning time does the queue buy before FDA posts its grade?**

Recall Queue exists to answer that question in one screen each morning, and to show its evidence without overclaiming.

### What it does

Recall Queue is a static, four-page web app with hash routing and no server, keys, or network calls.

- **Today's Queue (`/#/`)** is the decision screen. It opens on a ranked list of notices with priority rank, product category, class, a days-before-grade badge, past-rate context, and review state. The top 15% carry a priority flag. Selecting a notice opens a **why-flagged card**: the notice text with flagged phrases highlighted and explained in a numbered list (phrases, not color alone), how the score was built, the lead time compared with the verified median of 32 days, an uncertainty line, and a recommended human next step such as verifying inventory, contacting clinical engineering, or escalating under hospital procedure. A staffer can mark a notice **Reviewed**, **Escalate**, or **Return to unreviewed**; progress updates across the queue and survives a reload in the same tab. Filters (status, priority, category, lead-time window) and search update counts live, with a designed empty state and one-click recovery. **Export CSV** downloads the current view with rank, scores, reasons, provenance, and an ASCII evidence label. A small hero panel, "From tray to queue," toggles between arrival order and queue order to show why the ranking matters.
- **The Test (`/#/test`)** shows the proof: missed Class I recalls by method (blend 90, word counting alone 94, product-type history 116, each out of 217 Class I recalls in 1,792 held-back 2025–26 notices), the headline margin with its confidence interval (22.4% fewer than product-type history, CI 12.0–33.6%), the median warning (32 days before FDA's grade), the top-15% workload tradeoff (269 of 1,792 flagged, 1,523 not), data tables for every chart, and a plain list of what the test does and does not establish.
- **The Ablation (`/#/ablation`)** is a full page on the comparison Recall Queue does not win cleanly: word counting alone missed 94 versus the blend's 90 — 4.3% fewer, with a confidence interval that crosses zero.
- **Workflow & Limits (`/#/workflow`)** describes the five-step morning routine, the drafted mechanism, five plain limits (edited notice text, no early-alert comparison, held-back test not a live trial, counting nearly matched the blend, illustrative demo queue), what prospective validation would require, the openFDA data credit, and what Recall Queue is not.

The queue ships with **12 clearly labeled illustrative demo notices** written to exercise ranking, explanation, review states, and export. No real recall notice, manufacturer, date, or patient outcome is invented. The verified evidence is shown as aggregates on The Test, The Ablation, and Workflow & Limits.

### How we built it / mechanism

**The verified result (recorded in the project's locked fact card).** Each recall notice is scored by a blend of three signals: a notice reader, counts of warning and outcome words, and past Class I rates for the notice's product type. Each method ranks the same held-back notices, and the queue rule flags the top 15% of each ranking for priority review. On 1,792 held-back 2025–26 device recall notices, the blend's top-15% queue missed 90 of 217 Class I recalls; word counting alone missed 94; product-type history missed 116. The blend missed 26 fewer than product-type history, 22.4% fewer (CI 12.0–33.6%). The median warning came 32 days before FDA's grade. This is a historical backtest on real public data accessed through a CC0 Hugging Face copy of openFDA — not a live trial, not clinical validation, and not a prediction about today's notices.

**What the app computes.** The workspace contained no row-level data or results files, so the app does not pretend to re-run the test. Instead it separates the two layers on purpose. Verified aggregates live in one module (`src/data/facts.ts`) and feed The Test, The Ablation, Workflow & Limits, the hero statistic, and every derived figure (127/123/101 not missed, 26 and 4 fewer, 269 flagged and 1,523 not flagged from 15% × 1,792 = 268.8 rounded). The demo queue is deterministic arithmetic over 12 fixtures with **illustrative weights** (45% reader score, 25% word-count score capped at four triggers, 30% past Class I rate) and a top-15% quota of 2 of 12. Those weights are labeled illustrative everywhere and are not claimed to be the verified test's weights.

**Frontend.** Vite 8, React 19, TypeScript 5.9, React Router 7 with `HashRouter` and `base: './'`, so the built `dist/` runs from any static host without rewrites. No state library; the queue logic lives in pure modules (`src/lib/queue.ts`, `proof.ts`, `csv.ts`, `session.ts`) that the components and tests share. Review state, filters, and selection persist in `sessionStorage` under `recall-queue-session-v1`; a corrupted record is ignored. CSV is generated in the browser as a Blob download with 19 columns and a note that the weights are illustrative.

**Accessibility.** The queue is an `aria-activedescendant` listbox operable with Arrows, Home, End, PageUp/PageDown, Enter, and Space (Enter/Space confirm the active notice without scrolling). A skip link moves focus to the main content without changing the hash route. Focus moves to the selected notice's heading when opened from the hero tray, to the list when the active notice leaves view, and to the empty-state heading when the view empties; each change is announced in a polite live region. Every chart has a title that states the takeaway, axis labels with units, direct labels, an adjacent data table or text equivalent, and a caption naming the denominator. Colors keep fixed roles across pages (teal blend, slate counting, bronze product-type history, red Class I) and never carry meaning alone. `prefers-reduced-motion` disables transitions. On phones, wide evidence tables scroll inside a focusable, labeled region with a visible hint.

**Design.** A "morning-desk bulletin" system: paper `#f3efe6`, surface `#fbf9f4`, ink `#16191d`, danger `#b3261e`, teal, slate, bronze. Newsreader for headlines, Public Sans for interface text, IBM Plex Mono for labels, all bundled locally through `@fontsource`. Squared corners, hairline rules, no drop shadows, no decorative gradients, no dashboard-card grid. Each route has its own job and layout.

### The proof

| Method (queue rule: top 15%) | Class I recalls missed | Not missed | Class I total |
| --- | --- | --- | --- |
| **Blend (ours): notice reader + word counting + past rates** | **90** | 127 | 217 |
| Word counting alone | 94 | 123 | 217 |
| Product-type history (best simple rule) | 116 | 101 | 217 |

- **Evaluation set:** 1,792 held-back device recall notices, 2025–26. **Dangerous subset:** 217 Class I recalls. **Evidence level:** held-out historical test on real public data; aggregate results only.
- **Headline comparison:** blend vs product-type history — 90 vs 116 missed of 217, which is 26 fewer and **22.4% fewer** (CI **12.0–33.6%**). The whole interval sits above zero. "Ours first" ordering is used throughout; lower is better.
- **Narrow comparison (the honest ablation):** blend vs word counting alone — 90 vs 94 missed, 4 more calls, **4.3% fewer**, CI **crosses zero**. Counting alone nearly matched the blend.
- **Timing:** median **32 days** warning before FDA's grade. The app shows this as a median summary strip and states it is not a prediction for any single notice; no distribution is plotted because no row-level timing data exists in the workspace.
- **Workload:** the top-15% rule flags 15% of 1,792 = 268.8, rounded to **269 notices**, leaving 1,523 in the standard list. Fewer misses come at a bounded review burden.

**What the test establishes:** on these 1,792 held-back notices, the blend's top-15% queue missed fewer Class I recalls than product-type history (22.4% fewer, CI 12.0–33.6%), the median warning came 32 days before FDA's grade, and the queue's workload was a bounded 269 of 1,792 notices.
**What it does not establish:** that the reader reliably beats word counting; that Recall Queue beats FDA alerts, hospital systems, or commercial recall platforms (no early-alert comparison was run); or that it predicts today's notices or improves patient outcomes.

### Features

Only features that exist and were checked in the browser or tests:

1. **Ranked morning queue** — 12 illustrative notices with priority flags for the top 15% (2 of 12) and days-before-grade badges. Clicking, tapping, or keyboard-activating a notice opens its why-flagged card and keeps the row in view.
2. **Why-flagged card** — highlighted notice phrases mapped to numbered plain-language explanations, score contributions that sum to the blend score, past Class I rate versus the demo average, lead time versus the verified median of 32 days, an uncertainty row, and a recommended human next step. Each demo record is tagged Illustrative.
3. **Reviewed / Escalated / Return to unreviewed** — updates row state, card state, progress line and meter, filter counts, and the live-region message; focus is managed; state persists in `sessionStorage` for the tab.
4. **Filters and search** — status, priority, category, and lead-time window (boundary at 32 days: "32 or more" keeps 5 of 12, "Under 32" keeps 7 of 12), plus free-text search over ID, category, and phrase. Counts, active-filter line, and empty state update together. "Clear filters" restores everything in one click.
5. **Hero tray toggle** — "Queue order / Arrival order" shows the same 12 demo slips; the two Class I notices sit at arrival positions 4 and 7 and move to ranks 1–2 in queue order. Clicking a priority ticket opens it, clearing filters if needed.
6. **CSV export** — downloads the current view (12 or filtered) as `recall-queue-illustrative-YYYY-MM-DD.csv` with 19 columns including rank, scores, word-count triggers, days before grade, status, reasons, uncertainty, recommended next step, and `ILLUSTRATIVE - not a real recall notice` on every row.
7. **Deep links** — `#/?notice=DEMO-09` opens a specific notice; unknown IDs fall back cleanly; hash routes work from static hosting.
8. **The Test** — three-method missed chart (full bars = 217 Class I), margin interval plot, 32-day median strip, top-15% waffle grid (each cell 1% of 1,792), two data tables with captions and notes, and a two-column "establishes / does not establish" panel (the Ablation page carries a third table).
9. **The Ablation** — 94 vs 90 chart and table, the CI-crosses-zero note, and three cards: what holds up, what does not, what the blend still adds.
10. **Workflow & Limits** — five-step morning routine, drafted mechanism chain, five plain limits, six prospective-validation steps, the openFDA credit card, and a "What Recall Queue is not" list.
11. **Designed 404** — any unknown hash shows a Not found view with routes back to the queue and the test.

### Challenges

- **No row-level data in the workspace.** The verified result was supplied only as aggregates. Building a demo queue without inventing real cases forced a hard separation: verified aggregates on evidence pages, 12 visibly labeled fixtures on the decision screen, and an explicit note that the demo weights are illustrative. Keeping those layers from drifting into each other was the main product and copy challenge, and it is enforced by one fact module plus tests.
- **Letting the ablation set the tone.** Counting alone missed 94 vs 90 — nearly matching the blend. Rather than burying it, we gave it a top-level page and wrote the product value as what the blend plus the queue adds: one ranked list with reasons, a bounded top-15% workload, lead time, and a review workflow.
- **A decision screen that is keyboard-complete.** Making selection, review, filters, and focus recovery work together (active notice filtered out, last unreviewed notice handled, selection hidden by filters) required explicit focus rules and regression tests; three of the fixes in the QA log came from browser QA on exactly those transitions.
- **Evidence tables on a phone.** Five numeric columns wrapped word by word at 375px. Each table now scrolls inside a labeled, focusable region with a visible hint, while the page itself never scrolls sideways.
- **A static bundle that stays small.** Fonts are bundled per-script via `@fontsource` and only the needed subsets load; the production JS is 105 KB gzipped and the whole `dist/` is 908 KB on disk.

### Accomplishments

- **A clean, honest margin with every guardrail visible:** 22.4% fewer Class I recalls missed than product-type history (90 vs 116 of 217, CI 12.0–33.6%), shown with denominator, baseline, interval plot, and "ours first" ordering on one page.
- **An ablation that costs us the easy pitch and earns trust instead:** 94 vs 90, 4.3% fewer, CI crossing zero, given its own route and its own card titled "What does not hold up."
- **A decision surface, not a dashboard:** ranked listbox, why-flagged card with phrase-level text explanations, review states that persist, live counts, deep links, and a real 19-column CSV export.
- **Proof that survives scrutiny:** 102 tests and 122 browser checks at freeze, including exact-value assertions for every verified figure and regression tests for the bugs found in QA.
- **A prebuilt submission package:** 15 screenshots, a captioned looping GIF captured from the live build, a 1536×1024 flat poster thumbnail with only allowed text, a timed video script, a QA log, and a claim audit.

### What we learned

- **Simple word counting is strong.** On this test it missed 4 more Class I recalls than the blend, and the confidence interval crosses zero. Any honest story must start there, not with a claim that the reader beats counting.
- **The baseline is the story.** The real gain is over product-type history, the rule a staffer could follow without reading notices: 116 missed versus 90.
- **Denominators and workload travel together.** "Fewer misses" means little without "of 217 Class I within 1,792" and "while reviewing 269 of 1,792." Showing all three on one page made the result feel measured rather than marketed.
- **Honesty is a design constraint, not a paragraph.** Labels have to live at the point of use — on every card, every CSV row, every GIF caption — or a judge has to guess what is real.

### What's next (future work, not done)

1. Freeze the queue snapshot before FDA posts each grade, with a timestamp anyone can check.
2. Archive the exact notice text staff saw on day one, so later edits cannot blur what the system read.
3. Compare against real early-alert baselines: FDA alerts, hospital systems, and commercial recall platforms.
4. Track what staff did after each flag (verified inventory, contacted clinical engineering, escalated, closed as not applicable) and measure false positives and daily queue size for a real hospital.
5. Run a prospective study with biomedical and clinical engineering staff before claiming workflow or safety benefit.
6. Publish a per-notice error breakdown and a reader-only ablation.

### Limitations and responsible use

- **Held-back test, not a live trial.** The result is a historical backtest on 1,792 notices from 2025–26. It is not a prediction about today's notices and it is not clinical validation.
- **Notice text can change after the recall.** FDA notice text may have been edited after posting, so the historical text the reader saw may not match what staff saw on day one. A live deployment would need to archive notice text exactly as published.
- **No early-alert comparison was run.** Recall Queue was not compared with FDA alerts, hospital systems, or commercial recall platforms. The test compares ranking rules on the same notices; it does not measure who tells a hospital first.
- **Word counting alone nearly matched the blend** (94 vs 90; 4.3% fewer; CI crosses zero).
- **The demo queue is illustrative, not real.** The 12 notices in Today's Queue are fixtures, labeled everywhere, including the CSV. The workflow is designed and tested as software, not field-tested with hospital staff. The demo weights are illustrative and are not claimed to be the verified test's weights.
- **Human oversight is the design.** The queue prioritizes human review. It does not replace clinical judgment, regulatory review, or hospital recall procedure. It does not file anything with the FDA or any regulator, does not connect to hospital inventory or EHR systems, and uses no patient data. It is not a regulatory filing tool, an FDA submission channel, an inventory/EHR/patient-record integration, an FDA-endorsed or FDA-affiliated product, or a validated clinical or prospective prediction tool.
- **Orange flags for a live pilot:** the reader's inputs and failure modes on novel device text, daily flagged volume in a real hospital, and false-positive load are not yet measured.

### Sources and licenses

- **Data:** device recall notices from **openFDA**, accessed through a **CC0-licensed Hugging Face copy of the openFDA device recall data**, as provided in the project record. openFDA is a U.S. Food and Drug Administration data service. This project is not endorsed by or affiliated with the FDA and uses no FDA seal, logo, or government branding.
  - **AARON — OPEN ITEM:** the exact Hugging Face dataset URL/handle was not present in this workspace. Confirm it from the project record and insert it here before publishing. Do not guess.
- **Evaluation result:** the verified held-back aggregate result recorded in `docs/FACT_CARD.md` (1,792 held-back notices; 217 Class I; 90 / 94 / 116; 22.4%, CI 12.0–33.6%; 4.3%, CI crosses zero; median 32 days).
- **Fonts (SIL Open Font License 1.1, bundled via `@fontsource`):** Newsreader (Production Type), Public Sans (U.S. Web Design System / Libre Franklin derivative), IBM Plex Mono (IBM).
- **Open-source software:** React 19, React DOM, React Router 7, Vite 8, Vitest 5, Testing Library (`@testing-library/react`, `jest-dom`, `user-event`), and jsdom (MIT); TypeScript 5.9 and playwright-core (Apache-2.0).
- **Icons, images, audio:** none from third parties. The wordmark, queue slips, stamps, and charts are drawn in HTML/CSS/SVG in this repository. No stock photography, no patient imagery.
- **Repository license:** none chosen yet — **AARON** to decide before publishing.

### AI-use disclosure

This entry was built in an AI-assisted coding session. Freebuff (a coding agent) helped draft the product concept within the team's locked fact card, wrote the application code, tests, styles, chart components, screenshot and GIF scripts, thumbnail HTML, and drafts of this packet, the README, the QA log, the claim audit, and the video script. Aaron Qin directed the work, supplied the verified evaluation result and the entry requirements, is the final decision-maker, and must review and approve every asset and sentence before submission. Muse (acting as architect, QA lead, and adversary coordinator) set the honesty boundaries and the claim contract from the project record. The verified experiment, data collection, and evaluation were not produced by the AI in this session; they were supplied as the locked fact card. No private prompts, credentials, or account data are included in the project. No AI model runs inside the product.

### Closing decision line

Tomorrow morning, a staffer opens one ranked queue, reads why each notice was flagged, checks the first notice's inventory, and escalates under hospital procedure — about a month before FDA's grade, with the limits written down where everyone can see them.

---

## 3. Built With

**Languages:** TypeScript 5.9, HTML5, CSS3 (custom properties, grid, flexbox, container-free responsive layout at 1024px and 760px breakpoints), JavaScript (Node scripts for QA and assets).

**Frameworks and libraries:** React 19 (`react`, `react-dom`), React Router 7 (`HashRouter`, `Routes`, `Route`, `NavLink`, `useSearchParams`), Vite 8 with `@vitejs/plugin-react`.

**Fonts:** `@fontsource-variable/newsreader` (roman + italic), `@fontsource-variable/public-sans`, `@fontsource/ibm-plex-mono` (600 weight), bundled locally.

**Data and evaluation:** verified held-back result on 1,792 2025–26 device recall notices (217 Class I) from openFDA via a CC0 Hugging Face copy of the openFDA device recall data; aggregate facts only; 12 illustrative demo notices written in-repo. No database, no API keys, no network calls at runtime.

**Testing and QA:** Vitest 5, jsdom 31, `@testing-library/react`, `@testing-library/jest-dom`, `@testing-library/user-event`, playwright-core driving the cached Chromium headless shell, Node scripts (`browser-qa.mjs`, `capture.mjs`, `make-gif.mjs`, `make-thumbnail.mjs`).

**Assets and tooling:** HTML/CSS poster (`design/thumbnail.html`) rendered to PNG by headless Chromium; ffmpeg (palette-based GIF encoding, composition in Chromium); `sips` only for dimension checks; tsc.

**Deploy target (prepared, not executed):** any static host for the `dist/` folder — Netlify, Cloudflare Pages, Vercel, or GitHub Pages. No hosting account was connected, and no sponsor platform is integrated or claimed.

**AI tools:** Freebuff coding agent (code, tests, assets, drafts), Muse (architecture, QA, claim contract). See AI-use disclosure above.

---

## 4. Data, sources, and license credits (form-ready)

> Device recall notices come from openFDA, accessed through a CC0-licensed Hugging Face copy of the openFDA device recall data. openFDA is a U.S. Food and Drug Administration data service; this project is not endorsed by or affiliated with the FDA and uses no FDA seal, logo, or government branding. Fonts: Newsreader, Public Sans, and IBM Plex Mono under the SIL Open Font License 1.1, bundled via @fontsource. Built with React, React Router, Vite, and TypeScript (MIT).

**AARON — confirm before publishing:** exact Hugging Face dataset URL/handle (missing from this workspace).

---

## 5. Built With / AI disclosure — short form (if the form has a small field)

> AI-assisted build: Freebuff (coding agent) wrote the code, tests, assets, and copy drafts under Aaron Qin's direction and the team's locked fact card; Muse set the architecture, QA, and honesty constraints; Aaron is the final reviewer and decision-maker. No AI model runs in the product. The verified held-back result was supplied by the team as a locked fact card and is not generated by the AI.

---

## 6. Screenshots, thumbnail, and GIF

All screenshots were captured from the production build with `scripts/capture.mjs` (1440×900 desktop or 390×844 mobile at 2× pixel density, reduced motion on, cursor hidden). Captions describe the state shown.

### Screenshot list with captions

| File | Size | Caption (for Devpost) | Suggested placement |
| --- | --- | --- | --- |
| `screenshots/01-todays-queue-desktop.png` | 1440×900 | **Cold open of Today's Queue.** Above the fold: the user and decision, "90 vs 116" with denominator (217) and baseline (product-type history), the 22.4% margin and CI, the "Open the top notice" action, the illustrative label, and the "From tray to queue" panel. | Gallery cover, or first image in "What it does" |
| `screenshots/02-queue-filtered-escalated-desktop.png` | 1440×900 | **Decision state.** Rank 1 marked reviewed, rank 2 escalated, lead-time window set to "Under 32 days"; the list updates to 7 of 12 while the why-flagged card stays in view. | "What it does" |
| `screenshots/02b-hero-arrival-order.png` | 1440×900 | **Hero panel in Arrival order.** The same 12 demo slips: both Class I notices sit at arrival positions 4 and 7 before queue order pulls them to ranks 1–2. | "What it does" or "Inspiration" |
| `screenshots/03-queue-empty-state-desktop.png` | 1440×900 | **Designed empty state.** A search with no matches names what is missing and offers one-click recovery to the full illustrative queue. | "Features" |
| `screenshots/04-the-test-desktop.png` | 1440×900 | **The Test.** Missed Class I recalls by method: blend 90, word counting alone 94, product-type history 116, each out of 217 Class I recalls in 1,792 held-back 2025–26 notices. | "The proof" |
| `screenshots/04b-the-test-full.png` | 1440×4255 | **Full Test page.** Interval plot (22.4% fewer, CI 12.0–33.6%), 32-day median warning strip, top-15% workload grid (269 flagged, 1,523 not), two data tables, and what the test does and does not establish. | "The proof" |
| `screenshots/05-the-ablation-desktop.png` | 1440×900 | **The Ablation.** Word counting alone missed 94 vs the blend's 90 — 4.3% fewer with a confidence interval that crosses zero. | "What we learned" |
| `screenshots/05b-the-ablation-full.png` | 1440×2727 | **Full Ablation page.** The narrow comparison table, "What holds up," "What does not hold up: 'The reader beats word counting'," and "What the blend still adds." | "What we learned" |
| `screenshots/06-workflow-limits-desktop.png` | 1440×900 | **Workflow & Limits.** A person reviews the queue; the limits are written down. | "Limitations" |
| `screenshots/06b-workflow-limits-full.png` | 1440×3895 | **Full Workflow & Limits page.** Five-step morning routine, drafted mechanism, five plain limits (edited notice text, no early-alert comparison, held-back test, counting nearly matched, illustrative demo), prospective validation steps, openFDA credit, and "What Recall Queue is not." | "Limitations" |
| `screenshots/07-not-found-desktop.png` | 1440×900 | **Designed 404.** Any unknown hash route gives a clear way back to the queue and the test. | Optional, "Features" |
| `screenshots/08-todays-queue-mobile.png` | 780×1688 | **Today's Queue on a phone (390×844 at 2×).** The headline, proof statistic, and primary action stay above the fold. | Mobile section, "What it does" |
| `screenshots/09-why-flagged-mobile.png` | 780×1688 | **Why-flagged card on mobile.** Tapping rank 1 moves to the card: flagged phrases, numbered text explanations, lead time labeled illustrative, and the next human step. | Mobile section |
| `screenshots/09b-reviewed-mobile.png` | 780×1688 | **Reviewed on mobile.** Marking reviewed moves progress to 1 of 12 handled; the card stays open for Escalate or Return to unreviewed. | Mobile section |
| `screenshots/10-the-test-mobile.png` | 780×1688 | **The Test on mobile.** The 90 / 94 / 116 bars stack cleanly; the wide data tables scroll sideways inside a labeled region below. | Mobile section |

**GIF embed for the description** (place after "What it does" or in "Features"):

```markdown
![Animated demo: ranked queue with 12 illustrative notices, click rank 2 to open the why-flagged card with highlighted phrases and a 27-day lead-time badge, mark it reviewed so progress moves to 1 of 12, filter to Unreviewed so 11 of 12 show and selection moves to the next notice, then clear the filter. Caption bar states 90 vs 116 Class I recalls missed out of 217.](demo-queue.gif)
```

### Thumbnail

- **File:** `submission/thumbnail.png` — **1536×1024** (3:2), flat editorial poster, no dashboard screenshot, no FDA mark, no patient imagery.
- **Visible text (transcribed from the rendered file and diffed against the allowed list):**
  1. `Recall Queue`
  2. `Which recalls do you act on today?`
  3. `90 vs 116`
  4. `dangerous recalls missed — 22% fewer`
  5. `32 days before the FDA grade`
- **Nothing else:** the wordmark glyph, paper slips, bars, and queue lines contain no words or numbers.
- **Caption / alt text (names the baseline that the poster's fixed text list cannot hold):** "Recall Queue thumbnail: 'Which recalls do you act on today?' with 90 vs 116 dangerous recalls missed — 22% fewer than product-type history — and 32 days before the FDA grade. Teal bar = Recall Queue blend (90); bronze bar = product-type history (116)."
- **Small-size check:** at 320px wide the smallest line renders at about 12px and the headline at about 27px.

### GIF

- **File:** `submission/demo-queue.gif` — 1100×744, 6 captioned frames at ~2.1 s each (last frame held longer), loops cleanly, ~828 KB, no audio.
- **What it shows:** hero proof (90 vs 116 of 217, baseline labeled in the frame) → ranked queue with top 15% (2 of 12) flagged and rank 1's 41-day illustrative badge → click rank 2 (Ventilators), why-flagged phrases, numbered explanations, 27-day illustrative badge → Mark reviewed, progress 1 of 12 → filter Unreviewed, 11 of 12, selection moves to rank 3 → clear filter, 12 return, reviewed state kept in the tab.
- **Captions (burned in with Public Sans, the site's own font):**
  1. "90 vs 116 Class I recalls missed out of 217. The queue below is illustrative."
  2. "Ranked queue: top 15% (2 of 12) flagged. Rank 1 shows 41 days before FDA grade."
  3. "Click rank 2: why-flagged phrases, explanations, and 27 days before grade."
  4. "Mark reviewed: progress moves to 1 of 12 handled. Row, card, and meter update."
  5. "Filter to Unreviewed: 11 of 12 shown. Selection moves to the next notice."
  6. "Clear the filter: all 12 return. The reviewed state stays saved in this tab."

### Video

- **Status:** **AARON — not recorded.**
- **Plan:** ~78-second screen capture of the live build, proof landing before 0:30, one ablation beat, one boundary beat, closing on the morning decision. Full shot list, narration, on-screen text, and recording checklist: [`submission/VIDEO_SCRIPT.md`](VIDEO_SCRIPT.md).
- **Link placeholder:** `AARON_PASTE_VIDEO_URL_HERE`

---

## 7. Test count, build, and QA summary

| Item | Result |
| --- | --- |
| Unit/integration tests | **102 passed** in 6 files (`proof` 12, `queue` 35, `csv` 8, `session` 7, `ProofPages` 17, `TodayQueuePage` 23) |
| Browser QA | **122 / 122** checks passed, 0 console errors (`docs/qa/browser-qa-results.json`; sample export `docs/qa/sample-export.csv`) |
| Typecheck | `npx tsc --noEmit` clean |
| Production build | `npm run build` succeeds — JS 353,385 B (104,803 B gzip), CSS 53,082 B (10,006 B gzip), 33 local woff2 subsets, `dist/` 908 KB on disk |
| QA log | [`docs/QA_LOG.md`](../docs/QA_LOG.md) — 8 passes, 17 issues found and fixed with retests, gaps stated |
| Claim audit | [`docs/CLAIM_AUDIT.md`](../docs/CLAIM_AUDIT.md) — number trace, forbidden-claim check, asset audit, adversarial self-audit |

**Reproduce:**

```bash
npm install
npm test            # 102 tests
npm run build       # tsc --noEmit && vite build
npm run preview     # http://127.0.0.1:4283  (terminal 1)
npm run qa:browser  # 122 browser checks     (terminal 2, needs preview running)
```

---

## 8. Live demo and repository — blocked steps for Aaron

**Nothing was deployed, uploaded, or pushed.** The production build in `dist/` is complete and was used for every screenshot, the GIF, and all QA.

**Deploy (≈2 minutes once signed in to a static host):**

1. Build: `npm run build` (already succeeds; `dist/` is current).
2. Upload the `dist/` folder to any static host, or connect the repository with build command `npm run build` and output directory `dist`.
   - **Netlify / Cloudflare Pages:** drag-and-drop `dist/` or connect the repo with no extra settings.
   - **Vercel:** framework preset "Vite", output `dist`.
   - **GitHub Pages:** publish the contents of `dist/` (e.g. a Pages workflow or `gh-pages` branch). Hash routes need no 404 rewrite.
3. Open the live URL and check `/`, `/#/test`, `/#/ablation`, `/#/workflow`, `/#/?notice=DEMO-09`, and one unknown hash (should show the 404 view).
4. Paste the verified URL into §1 "Live demo URL" and into Devpost's Website field.

**Repository:** local git history only. To publish, create the remote on Aaron's GitHub account and push (AARON's step).

---

## 9. Freeze checklist

| Item | Status |
| --- | --- |
| Locked fact card (`docs/FACT_CARD.md`) | DONE |
| Verified aggregates in one module (`src/data/facts.ts`) with tests | DONE |
| Today's Queue decision page (`#/`) | DONE |
| The Test (`#/test`) | DONE |
| The Ablation (`#/ablation`) | DONE |
| Workflow & Limits (`#/workflow`) | DONE |
| 404 view | DONE |
| 12 illustrative notices labeled at point of use (UI, CSV, GIF, README, packet) | DONE |
| Keyboard/a11y pass + reduced motion + 375/390 mobile | DONE |
| Empty, completed, persistence, corrupt-session, deep-link states | DONE |
| 102 tests passing; typecheck clean; production build succeeds | DONE |
| 122/122 browser checks | DONE |
| 15 screenshots in `submission/screenshots/` | DONE |
| `submission/thumbnail.png` (1536×1024, allowed text only) | DONE — Aaron to view |
| `submission/demo-queue.gif` (captioned, looping) | DONE — Aaron to view |
| `submission/VIDEO_SCRIPT.md` | DONE — recording is AARON's step; N/A if video is optional |
| `submission/DEVPOST_PACKET.md` (this file) | DONE — Aaron to review/approve |
| README with run/test/build commands | DONE |
| QA log (`docs/QA_LOG.md`) | DONE |
| Claim / number audit (`docs/CLAIM_AUDIT.md`) | DONE |
| Adversarial self-audit | DONE (in claim audit §6) |
| Independent audit pass (`freebuff-auditor`) and fixes | DONE — see §11 |
| Local git commits (no AI trailers, no push) | DONE |
| Exact Hugging Face dataset URL in credits | **BLOCKED — AARON:** not in workspace; confirm from project record |
| Live demo deployed and verified | **BLOCKED — AARON:** needs host account |
| Repository published | **BLOCKED — AARON:** needs GitHub account; local repo ready |
| Video recorded and uploaded | **AARON** if required by the event; script ready |
| Devpost form filled and submitted | **AARON** — nothing submitted by the builder |

---

## 10. Claim-audit checklist (inline)

Full trace: [`docs/CLAIM_AUDIT.md`](../docs/CLAIM_AUDIT.md).

- [x] Every verified number traced to `docs/FACT_CARD.md`, transparent arithmetic, or a counted asset (audit §1–2)
- [x] Exact headline claim used, not strengthened; "ours first" ordering with "lower is better" stated
- [x] Percentages name their baseline in the same sentence or visual label; denominators shown (217 of 1,792)
- [x] Confidence intervals shown for both comparisons; 4.3% comparison states that its CI crosses zero
- [x] Ablation disclosed: word counting alone missed 94 vs the blend's 90
- [x] Edited notice text disclosed (The Test Finding 3, Workflow & Limits limit 1)
- [x] No early-alert comparison disclosed (The Test, The Ablation, Workflow & Limits, packet)
- [x] Illustrative labels at the point of use in the UI, CSV, GIF, README, and packet; no invented real recalls, manufacturers, dates, or outcomes
- [x] No "AI beats word counting"; no AI claim for a rule-based demo; no fake FDA seal, logo, endorsement, or government branding
- [x] No patient-harm imagery or fear marketing; human oversight stated in the footer, the queue, Workflow & Limits, and the packet
- [x] No deployment, clinical/field validation, user-testing, partnership, or sponsor claims
- [x] Thumbnail text transcribed from the rendered file and diffed against the allowed list; baseline named in the caption and alt text
- [x] GIF captions match the frames and the live site's behavior; illustrative label present
- [x] Screenshot captions match the captured states (15 files)
- [x] No secrets, API keys, environment values, or personal data in the repo, build, screenshots, or logs
- [ ] **Open (AARON):** insert the exact Hugging Face dataset URL in Sources (§2) before publishing
- [ ] **Open (AARON):** add the live URL after deploying and click through the five views
- [ ] **Open (AARON):** add the video URL if the event requires a video

---

## 11. Independent audit record

One `freebuff-auditor` pass ran on the completed entry and then was not repeated. Scores before fixes: **SPEC 8.0, DESIGN 7.5, CORRECTNESS 7.0, QUALITY 6.5**. It re-ran the test suite, build, and browser QA, exercised the preview with Playwright (keyboard, skip link, listbox keys, CSV download, overflow sweeps at 320/375/390/768/1024/1280/1440, contrast spot checks at 6.71–8.82:1, network requests), and reviewed the packet and assets.

**Real defects found and fixed by the builder:**

1. **Skip link changed the hash route and sent keyboard users to the 404 page.** It now prevents the default hash change, focuses `#main-content`, and scrolls to it. Covered by 4 new browser checks (Tab then Enter on `/`, `/test`, `/ablation`, `/workflow`) and a unit test.
2. **Space on the queue listbox scrolled the page about 860px and did nothing.** Enter/Space now confirm the active notice and re-announce it without scrolling; covered by a new browser check.
3. **Meta description paraphrased the headline** ("missed 22% fewer"). Corrected to the approved "misses 22% fewer…" and rebuilt.
4. **Documentation overstated several checks and facts** (skip-link target, both CTAs, Enter/Space, Previous/Next wrapping, "Reset review" label, 33 vs 36 bundled font files, two vs three tables on The Test, license attributions, gradient location, unused `FACT_REMINDER` export, duplicated not-missed arithmetic). Everything was corrected, the missing browser checks for both hero CTAs and skip link were added, the unused export was removed, and duplicated arithmetic now uses `notMissed()` and `PROOF.fewerMissedVsHistory`.
5. **Packet lacked an inline claim-audit checklist and a completed audit section.** Added as §10 and §11.

**Audit suggestions not taken at freeze** (design refactors with regression risk and no user-visible defect): extracting a shared `DataTable` component, a single focus-intent hook, and CSS consolidation.

**Audit-confirmed good:** claims and number hygiene in the product (all numbers read from `facts.ts`, no forbidden claims), thumbnail text (exactly the five allowed strings), GIF frames and captions, illustrative labeling at the point of use, assets and dimensions, CSV export contents, local commit history, and the blocked-deploy notes.

**Re-verification after fixes:** `tsc --noEmit` clean; **102 tests passed** in 6 files; production build succeeds; **122/122 browser checks passed**; 0 console errors. The fixes change no visible pixels, so the 15 screenshots, thumbnail, and GIF remain current.
