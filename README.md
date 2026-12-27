# Recall Queue

**Reading the notice misses 22% fewer dangerous recalls than going by product type, about a month before FDA's grade.**

Recall Queue is a static web app that ranks medical-device recall notices for a biomedical, clinical-engineering, or supply-chain staffer's morning review. It shows which notices belong at the top of today's queue, why each one was flagged, and how much warning time the queue provides.

| Where | What |
| --- | --- |
| Live demo | **Not deployed yet** (see [Deploy](#deploy-this-is-blocked-on-credentials)). Production build is ready in `dist/`. |
| Devpost packet | [`submission/DEVPOST_PACKET.md`](submission/DEVPOST_PACKET.md) |
| Video script | [`submission/VIDEO_SCRIPT.md`](submission/VIDEO_SCRIPT.md) |
| Claim audit | [`docs/CLAIM_AUDIT.md`](docs/CLAIM_AUDIT.md) |
| QA log | [`docs/QA_LOG.md`](docs/QA_LOG.md) |
| Locked fact card | [`docs/FACT_CARD.md`](docs/FACT_CARD.md) |

## What is real and what is illustrative

- **Verified held-back test result (aggregate only):** on 1,792 held-back 2025–26 device recall notices, a queue rule that flags the top 15% for priority review missed **90** Class I recalls with the blend (notice reader + word counting + past rates), **94** with word counting alone, and **116** with product-type history, out of **217** Class I recalls. The blend missed **22.4% fewer** Class I recalls than product-type history (CI 12.0–33.6%), and the median warning came **32 days** before FDA's grade. This is a historical backtest on real public data, not a prediction about today's notices and not clinical validation.
- **The 12 notices in Today's Queue are illustrative demo records.** Product categories, notice text, highlighted phrases, reader scores, warning-word counts, past Class I rates, lead times, scores, and statuses are fixtures written to exercise ranking, explanation, review states, and export. They are labeled `Illustrative` everywhere they appear, including the CSV. None is a real recall notice, manufacturer, or outcome.
- **The demo blend weights are illustrative:** 45% reader score, 25% word-count score (capped at 4 triggers), 30% past Class I rate. They order the 12 demo notices only and are not claimed to be the weights of the verified test.
- **No model runs in this app.** The queue is deterministic arithmetic over the fixtures. No API keys, no network calls, no analytics, no patient data.

Full fact boundaries: [`docs/FACT_CARD.md`](docs/FACT_CARD.md).

## Pages

The app uses hash routing so it can be hosted as plain static files with no rewrite rules.

| Route | View | Job |
| --- | --- | --- |
| `#/` | **Today's Queue** | The decision screen: ranked illustrative notices, lead-time badges, progress, filters/search, why-flagged card, review actions, CSV export. Deep link: `#/?notice=DEMO-09`. |
| `#/test` | **The Test** | The evidence: 90 / 94 / 116 missed of 217, CI 12.0–33.6%, median 32-day warning strip, top-15% workload grid (269 of 1,792), data tables, what the test does and does not establish. |
| `#/ablation` | **The Ablation** | The honest narrow comparison: counting alone missed 94 vs the blend's 90 (4.3% fewer, CI crosses zero). What holds up, what does not, what the blend still adds. |
| `#/workflow` | **Workflow & Limits** | The five-step morning routine, drafted mechanism, five plain limits, what prospective validation would require, data credit, and what Recall Queue is not. |
| anything else | **Not found** | 404 view with links back to the queue and the test. |

## Run, test, build

Requires Node 20+ (built and verified on Node 26) and npm. No environment variables or API keys are needed for the app.

```bash
npm install
npm run dev        # http://127.0.0.1:5189
npm test           # Vitest: 6 files, 102 tests
npm run typecheck  # tsc --noEmit
npm run build      # typecheck + Vite production build into dist/
npm run preview    # serves dist/ at http://127.0.0.1:4283
```

Verified at freeze: `tsc --noEmit` clean, **102 tests passed in 6 files**, `vite build` succeeds (JS 353 KB / 105 KB gzip, CSS 53 KB / 10 KB gzip, fonts bundled locally via `@fontsource`), production build is about 908 KB on disk.

### Browser QA and asset scripts

These scripts use `playwright-core` with the Chromium headless shell already in the local Playwright cache. Set `CHROMIUM_PATH` to override the binary. `ffmpeg` on `PATH` is needed for the GIF only.

```bash
npm run preview                    # terminal 1: serves dist/ on 127.0.0.1:4283
npm run qa:browser                 # terminal 2: 122 browser checks -> docs/qa/browser-qa-results.json + docs/qa/sample-export.csv
npm run capture                    # 15 screenshots -> submission/screenshots/ and 6 GIF frames -> screenshots/_tmp/
npm run gif                        # submission/demo-queue.gif from the captured frames
npm run thumbnail                  # submission/thumbnail.png (1536x1024) from design/thumbnail.html
```

The scripts refuse to run if the preview server is not up. Do not point them at another project's server; the default port is 4283 and was chosen because 4173 was already in use on this machine.

## Project layout

```
src/
  data/facts.ts                 single source of truth for every verified number
  data/illustrativeNotices.ts   12 labeled demo notices + illustrative blend weights
  lib/proof.ts                  fact formatting, percent-fewer, workload arithmetic
  lib/queue.ts                  scoring, ranking, filters, counts, selection, phrase split
  lib/csv.ts                    19-column CSV builder with ASCII evidence label
  lib/session.ts                sessionStorage persistence (key: recall-queue-session-v1)
  components/                   Layout, HeroVisual, QueueList, NoticeDetail, Charts, Tags
  pages/                        TodayQueuePage, TestPage, AblationPage, WorkflowPage, NotFoundPage
  styles/                       base.css, queue.css, evidence.css
  test/                         setup + shared render helper
  **/*.test.ts(x)               102 tests
docs/                           FACT_CARD.md, QA_LOG.md, CLAIM_AUDIT.md, qa/
design/thumbnail.html           editorial poster source for the 1536x1024 thumbnail
scripts/                        capture.mjs, browser-qa.mjs, make-gif.mjs, make-thumbnail.mjs
submission/                     DEVPOST_PACKET.md, VIDEO_SCRIPT.md, screenshots/, thumbnail.png, demo-queue.gif
```

## Data source and credit

Recall Queue relies on the verified evaluation recorded in `docs/FACT_CARD.md`, computed on device recall notices from **openFDA** accessed through a **CC0-licensed Hugging Face copy of the openFDA device recall data**, as provided in the project record. openFDA is a U.S. Food and Drug Administration data service; this project is not endorsed by or affiliated with the FDA and uses no FDA seal, logo, or government branding.

- **Open item for Aaron:** the exact Hugging Face dataset URL/handle was not present in this workspace. Confirm it from the project record and add it to the Devpost data credit before publishing.
- The workspace contained no row-level data or results files, so the app does not ship or display any real notice records. Every displayed notice is a fixture.

## Design and accessibility notes

- Direction: "morning-desk bulletin" — paper `#f3efe6`, surface `#fbf9f4`, ink `#16191d`, danger `#b3261e`, blend teal `#0d5c63`, counting slate `#56688a`, history bronze `#7a5e33`. Newsreader for display, Public Sans for UI, IBM Plex Mono for labels. Squared corners, hairline rules, no drop shadows or decorative gradients. The only gradient is the striped amber segment of the queue progress meter, which marks escalated notices.
- The same colors follow the same roles on every page and chart; color is never the only cue (Class labels are written, meter segments are numbered and listed, reviewed/escalated states carry text labels).
- Queue is an `aria-activedescendant` listbox: arrow keys, Home, End, and PageUp/PageDown move and open the active notice; Enter/Space confirm it without scrolling the page. Every chart has an adjacent data table or text equivalent. `prefers-reduced-motion` disables transitions. A skip link precedes the header and moves focus to the main content without changing the hash route.
- Charts show all comparisons ("ours first" in tables and bars, lower is better), denominators, and baselines in the same sentence or visual.

## Limitations

- The result is a **historical backtest on 1,792 held-back 2025–26 notices**, not a live trial, not a prediction about today's notices, and not clinical validation.
- **FDA notice text may have been edited after the recall.** Historical text may not match what staff saw on day one. A live deployment would need to archive notice text exactly as published.
- **No early-alert comparison was run.** Recall Queue was not compared with FDA alerts, hospital systems, or commercial recall platforms.
- **Word counting alone nearly matched the blend** (94 vs 90 missed; 4.3% fewer, CI crosses zero). The app discloses this on The Test, The Ablation, and Workflow & Limits.
- The demo queue is **illustrative**, designed and tested as a workflow UI, not with hospital staff.
- The verified test's exact feature weights and model details are not stored in this workspace; the app shows verified aggregates and does not claim to reproduce the test model.

## Deploy (this is blocked on credentials)

Nothing has been deployed or published. The build is a static bundle in `dist/` (relative asset paths via `base: './'`, hash routes, no server or key). Aaron can publish it on any static host after signing in, for example:

- **Netlify / Cloudflare Pages / Vercel:** upload `dist/` or connect the repository with build command `npm run build` and output directory `dist`.
- **GitHub Pages:** publish `dist/` (for example with a `gh-pages` branch or Pages workflow). Hash routes need no 404 rewrite.

After deploying, open `/`, `/#/test`, `/#/ablation`, `/#/workflow`, and `/#/?notice=DEMO-09`, and confirm the five views load before putting the URL in the packet.

## License

No license has been chosen for this repository. Third-party credit: React, React Router, Vite, Vitest, Testing Library, and jsdom (MIT); TypeScript and playwright-core (Apache-2.0); Newsreader, Public Sans, and IBM Plex Mono via `@fontsource` (SIL Open Font License 1.1). Data credit as above (CC0 Hugging Face copy of openFDA; openFDA terms apply to the underlying data).
