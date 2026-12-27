# QA log — Recall Queue

Date: December 26–27, 2026 (America/Chicago). Verified against the production build (`npm run build`, served by `npm run preview` at `http://127.0.0.1:4283`).

| Check | Command / tool | Result at freeze |
| --- | --- | --- |
| Typecheck | `npx tsc --noEmit` | PASS |
| Unit + integration tests | `npx vitest run` | **101 passed** in 6 files (`proof` 12, `queue` 35, `csv` 8, `session` 7, `ProofPages` 16, `TodayQueuePage` 23) |
| Production build | `npm run build` | PASS — JS 353,385 B (104,803 B gzip), CSS 53,082 B (10,006 B gzip), 36 local woff2 subsets, `dist/` 908 KB |
| Browser QA | `node scripts/browser-qa.mjs` | **114 / 114 checks passed**, 0 console errors (`docs/qa/browser-qa-results.json`) |
| Screenshot capture | `node scripts/capture.mjs` | PASS — 15 screenshots in `submission/screenshots/`, 0 console issues |
| GIF | `node scripts/make-gif.mjs` | PASS — `submission/demo-queue.gif`, 1100×744, 147 frames, 14.7 s, ~828 KB, loops |
| Thumbnail | `node scripts/make-thumbnail.mjs` | PASS — `submission/thumbnail.png`, 1536×1024, no overflow, fonts loaded |

Browser QA sections (all passing): routes @1440 (26), keyboard flow (12), hero + detail interactions (9), review + persistence (21), empty state + search (4), CSV export download (7), deep link + corrupt session (2), navigation (12), mobile @375 (19), reduced motion (1), console (1).

Tooling note: everything was exercised in the Chromium headless shell used by Playwright on this machine. No Safari, Firefox, iOS, Android, or screen-reader (VoiceOver/NVDA) run was performed; see "Not verified" below.

## 1. Cold five-second pass — PASS

Opened `/#/` at 1440×900 and 390×844 with a clean session (`submission/screenshots/01-todays-queue-desktop.png`, `08-todays-queue-mobile.png`). Without scrolling, the first viewport answers:

- **Who and what decision:** eyebrow "Morning review for biomedical, clinical engineering, and supply-chain staff"; headline "Which recalls do you act on today?"; subhead says it flags the top 15% for morning review.
- **Proven result with baseline and denominator:** "90 vs 116", "Class I recalls missed out of 217. 22.4% fewer than product-type history (CI 12.0–33.6%) in 1,792 held-back 2025–26 notices."
- **Next click:** primary button "Open the top notice" (opens rank 1 in the why-flagged card and scrolls to it) and "See the held-back test".
- **Honesty label at the point of use:** "The queue, scores, and cards use 12 illustrative demo notices, labeled throughout. The test result is real held-out evidence." The hero panel is stamped ILLUSTRATIVE.
- **Hero visual:** "From tray to queue" maps 12 incoming slips to the ranked morning queue, pulling both Class I demo notices to ranks 1–2 with their lead-time badges; toggling "Arrival order" shows them buried at arrival positions 4 and 7.

Both CTAs were clicked in the browser QA (`hero + detail interactions`, 9 checks) and unit-tested.

## 2. Every-element pass — PASS (after fixes)

Every control was exercised in `scripts/browser-qa.mjs` or `src/pages/*.test.tsx`; no dead controls remain.

| Element | What was checked | Result |
| --- | --- | --- |
| Header nav (4 links + brand) | `aria-current`, route change, h1 change, scroll to top, no overflow at 1440 and 375 | PASS |
| Skip link | First Tab stop; jumps to `#main` | PASS |
| Hero toggle "Queue order / Arrival order" | `aria-pressed`, ticket order changes, both Class I tickets move to positions 4 and 7 in arrival order; clicking a priority ticket opens that notice | PASS |
| Hero "Open the top notice" | Clears filters if needed, selects rank 1, scrolls card into view, focuses card heading | PASS (bug fixed, see #2) |
| Queue listbox | 12 options; Arrow/Home/End/PageDown move the active option; Enter/Space opens; `aria-activedescendant` follows focus; selected row kept in view; detail card scrolls to top on change | PASS |
| Search / Status / Priority / Category / Lead-time window | Each updates counts and rows; combined filters tested; active-filter line lists every active filter; "Clear filters" restores 12 of 12; empty state for no match | PASS |
| Lead-time window boundary | "32 or more days" → 5 notices; "Under 32 days" → 7 notices (32 itself stays in 32+) | PASS (unit test) |
| Why-flagged card | Rank, product, ID, score, class/illustrative/status tags, lead-time days vs verified median 32, past rate vs demo average 20.1%, highlighted phrases with numbered text explanations, score contributions summing to the blend score (39.6 + 18.8 + 10.2 = 68.6 for DEMO-04), uncertainty line, recommended human next step | PASS |
| Mark reviewed / Escalate / Return to unreviewed | Progress line, meter cells, row tag, filter counts, live-region message, focus moves to card heading or list or empty-state heading; state saved to `sessionStorage` | PASS (bug fixed, see #1) |
| Previous / Next | Wraps across the filtered view, updates selection, moves focus appropriately | PASS |
| "Export N notices (CSV)" | Real download; filename `recall-queue-illustrative-YYYY-MM-DD.csv`; 19 columns; exports only the filtered view; label changes to "Export N filtered notices (CSV)"; ASCII evidence label `ILLUSTRATIVE - not a real recall notice` on every row; sample saved at `docs/qa/sample-export.csv` | PASS |
| Filters + hero interaction | Clicking hero ticket while filters hide that notice clears filters and opens it, with a live-region announcement | PASS (bug fixed, see #2) |
| Footer links | Routes to the other three pages, `aria-current` follows | PASS |
| 404 | Unknown hash shows Not found view (`07-not-found-desktop.png`); all four route links navigate; the 404 view shares the responsive layout that passes the 375px overflow checks on the other routes (not separately captured at 375) | PASS |

## 3. State pass — PASS

| State | How reached | Observation |
| --- | --- | --- |
| Cold / default | Fresh session | 12 of 12, rank 1 open, 0 of 12 handled |
| Selected + reviewed + escalated + filtered | Screenshot `02-queue-filtered-escalated-desktop.png` | Rank 1 reviewed, rank 2 escalated, window "Under 32 days" → 7 of 12 in view; selection resolved to the escalated notice |
| Empty / no results | Search "no such notice" (screenshot 03) | Designed empty panel: glyph, "No notices match these filters.", explains scope ("illustrative demo queue"), lists active filters, primary "Clear filters and show all 12" button; heading receives focus |
| Completed queue | Mark all 12 reviewed (unit test) | Completion message in live region, progress 12 of 12 handled, "Reset review progress" returns to clean state |
| Completed + no-results filter | Mark last unreviewed notice while "Unreviewed" filter is active (unit test) | Designed empty state with focus on its heading; progress updates first |
| Persistence | Reload after review/filter/selection; corrupted `sessionStorage` | State restored in the same tab; corrupted JSON ignored and app starts clean (unit + browser check) |
| Deep link | `#/?notice=DEMO-09`; unknown notice id | Selects DEMO-09 even if filters would hide it; unknown id falls back to a valid notice |
| Loading / error | Not reachable | The app is fully static with no network requests, so there is no loading or API error state. `?notice=` invalid input and corrupt session are the only input-error paths and are handled above. |
| Uncertain / abstain | Signals on the detail card | Each card has a labeled "Uncertainty" row stating what could change the call; the demo has no separate abstain state because scoring is deterministic arithmetic, and the card says so. |
| Reduced motion | `prefers-reduced-motion: reduce` browser context | Transitions disabled; state changes still visible (browser QA check) |
| 404 | `#/not-a-page` | Designed Not found page; header/footer intact |

## 4. Responsive pass — PASS (two issues fixed)

Viewports checked: **1440×900** desktop (all screenshots), **390×844** mobile (DPR 2, screenshots 08–10), **375×812** mobile (browser QA 19 checks + `docs/qa/mobile-375-empty-state.png`, the no-results empty state reached by filtering Status = Escalated), and section-by-section 375×812 captures of The Test, The Ablation, and Workflow & Limits reviewed during QA.

- No horizontal page overflow at 375, 390, or 1440 (checked in browser QA for every route).
- Mobile: after tapping a notice the page scrolls the why-flagged card into view; detail columns stack; chart labels wrap; progress cells shrink cleanly.
- **Fixed — tables squeezed on phones:** the three five-column evidence tables wrapped headers word by word at 375px. Each table now sits in a focusable, labeled scroll region (`.table-scroll`, 650px minimum table width) with the visible hint "Scroll the table sideways to see every column." on narrow screens. Re-checked at 375px: region scrolls (scrollWidth 650, clientWidth 341), page overflow stays 0, all columns reachable (`t1-table.png` / right-scrolled view during QA).
- **Not separately checked:** tablet width (768px) was not captured. The layout uses breakpoints at 1024px and 760px, so 768px behaves like the desktop two-column layout with the mobile table treatment; not visually verified.

## 5. Keyboard and accessibility pass — PASS (with stated gaps)

- Tabbing through the page: skip link → header → hero toggle → hero CTAs → queue → card → footer. Visible 3px focus outlines on every control (`:focus-visible`), checked in screenshots.
- Queue listbox is fully keyboard operable (Arrows, Home, End, PageUp, PageDown, Enter/Space) and covered by 12 browser checks plus unit tests. Focus moves to the selected card's heading when a notice is opened from the list, so the next Tab lands in the card.
- After "Mark reviewed" or "Escalate" the focus stays on the action button when it is still enabled, otherwise moves to the card heading; when the active notice leaves the filtered view, the selection moves to the next visible notice and focus stays in the list; when the view empties, focus goes to the empty-state heading. Each transition announces via a polite live region.
- Charts: every chart has a plain-language title with the takeaway, axis labels with units, a direct data table or visual table with caption, and text alternatives (`role="img"` with `aria-label` on the SVG plots; adjacent tables carry the values). No color-only encoding: class labels are written, legend swatches pair with text, meter segments are numbered and itemized.
- Semantic structure: one `h1` per route, ordered headings, `<header>`, `<main id="main">`, `<footer>`, `<nav aria-label="Primary">`, labeled form controls (`label for`), `aria-pressed` on the hero toggle, `aria-current="page"` on nav links.
- Automated checks: 1 RTL accessibility test (accessible names on every control, one h1, labeled filters, decorative SVGs hidden) plus browser QA checks for accessible names and live-region announcements.
- **Gaps:** no screen-reader session (VoiceOver) was run, and no automated contrast tool (axe) was run. Contrast was chosen by design tokens (ink on paper, paper on teal/red/bronze/slate) but not measured by a tool.

## 6. Number and claim pass — PASS (one open external item)

Full detail in [`docs/CLAIM_AUDIT.md`](CLAIM_AUDIT.md). Summary:

- Every verified number comes from `src/data/facts.ts`; UI strings compute percentages, differences, and workload from those constants. Tests assert the formatted outputs (90 / 94 / 116, 127 / 123 / 101, 217, 1,792, 269 / 1,523, 22.4%, 12.0–33.6%, 4.3%, 32 days, "2 of 12").
- A regex scan of every page, component, and data file found no stray verified-looking number outside the fact card, transparent arithmetic (268.8, 85%, 100%), or labeled demo values (12 notices, 2 of 12 flagged, demo weights 45/25/30, demo lead times 41/27/… days).
- Forbidden claims are absent in positive form: "AI beats word counting" appears only as a rejected claim on The Ablation, "beats" appears only inside "does not establish" statements, and "AI" is not used to describe the rule-based demo.
- One open item: the exact Hugging Face dataset URL is not in the workspace and is flagged for Aaron in the packet.

## 7. Adversary pass — PASS

Recorded in [`docs/CLAIM_AUDIT.md`](docs/CLAIM_AUDIT.md) § "Adversarial self-audit". Strongest objections and where the product answers them:

1. **"Is this just a dashboard?"** — Today's Queue is a working decision surface (ranked listbox, why-flagged card, review states, filters, CSV export); the proof lives on separate routes with their own jobs.
2. **"Why trust 22.4%?"** — Denominator 217 within 1,792 held-back 2025–26 notices, baseline named in every sentence, CI 12.0–33.6% shown as a plot, "ours first" ordering enforced.
3. **"Did you hide the losing comparison?"** — The Ablation is a top-level page: counting alone missed 94 vs 90, 4.3% fewer, CI crosses zero.
4. **"Why does the queue show demo notices if the test is real?"** — Workspace has no row-level data; demo fixtures are labeled everywhere (UI, CSV, README, packet), and the app never fabricates a real case.
5. **"Does it beat FDA alerts?"** — No comparison was run; stated on The Test, Workflow & Limits, and in the description.
6. **"What about edited notice text?"** — Disclosed next to the median and in limits.
7. **"Is the 32-day claim a guarantee?"** — The page calls it a median summary of the test, not a prediction for any single notice, and does not plot an invented distribution.
8. **"Why does the demo blend use 45/25/30?"** — Labeled illustrative in the UI, CSV note, README, and packet; the verified test's weights are not claimed.

## 8. Packet pass — PASS (assets verified; Aaron's review is the last step)

- All 15 screenshots, the GIF, and the thumbnail were opened during QA; captions in the packet describe what each file actually shows, with states taken from `scripts/capture.mjs`.
- Thumbnail text was transcribed from the rendered image and diffed against the allowed list: `Recall Queue` / `Which recalls do you act on today?` / `90 vs 116` / `dangerous recalls missed — 22% fewer` / `32 days before the FDA grade`. No other words, numbers, seals, or logos. The baseline ("product-type history") is named in the packet caption and alt text because the allowed thumbnail text leaves no room for a label.
- GIF captions match the six captured states; each caption names what changed. The GIF shows the live site's own behavior and no state that the site cannot reproduce.
- Filenames, dimensions, and test counts in the packet match the files on disk.
- **Not done by this pass:** Aaron has not yet reviewed/approved the packet or uploaded anything.

## Issues found and fixed (regression list)

| # | Issue | Fix | Retest |
| --- | --- | --- | --- |
| 1 | Focus stayed on a removed button when "Mark reviewed" emptied the filtered view | Increment `focusToken` on every review action so the empty-state heading takes focus when the list empties | Unit test "shows the designed completed + no-results state…"; browser QA review section; PASS |
| 2 | Clicking a hero priority ticket did nothing visible when filters hid that notice | `openFromHero` clears filters and search when the target is hidden, selects it, and announces the change | Unit tests "opens a hero notice that active filters hide…" / "opens the top notice…"; PASS |
| 3 | Sticky why-flagged card scrolled out of view on desktop | `.queue-pane--detail { align-self: stretch }`, `.detail { max-height: calc(100vh - 96px); overflow-y: auto }`, reset card scroll on notice change | Screenshot 02; browser QA hero + detail checks; PASS |
| 4 | Demo notice scroll position carried the previous card's offset after selecting a new notice | `sectionRef` scroll reset in `NoticeDetail` on `notice.id` change | Browser QA keyboard flow; PASS |
| 5 | Preview port 4173 was occupied by another project (Dilution Watch); first screenshot attempt captured the wrong app | Moved preview to 4283 and dev to 5189 with `--strictPort`; deleted the wrong image; recaptured all assets | `lsof` port check; all screenshots show Recall Queue; PASS |
| 6 | Class tag rendered a redundant letter stamp ("I Class I") in tickets and detail headers | Removed the stamp; the written "Class I" / "Class II" label is the non-color cue | Screenshot 01 re-viewed; tests still pass; PASS |
| 7 | Five-column evidence tables wrapped word by word at 375px | Added `.table-scroll` scroll region with `role="region"`, `tabIndex=0`, descriptive label, 650px minimum table width on mobile, and visible hint | 375px check: scrollWidth 650, clientWidth 341, page overflow 0; screenshots viewed; PASS |
| 8 | Workload-grid caption printed "1523" without a thousands separator | Use `toLocaleString('en-US')` for flagged and unflagged counts in the caption | Unit + build rerun; caption now reads "1,523"; PASS |
| 9 | Workflow page contained internal-sounding wording ("must be taken from the project record before submission", "before publishing" note about the workspace) | Reworded both sentences for judges while keeping the missing-URL disclosure | Re-read rendered text; PASS |
| 10 | GIF captions could not be burned in with ffmpeg (`drawtext` filter missing in this build); first crop cut the filter row | Composited captions in headless Chromium with the site's Public Sans font; changed queue framing to show the filter row, result count, list, and top of the why-flagged card | Final GIF frames viewed at two timestamps; PASS |
| 11 | Thumbnail caption wrapped with "fewer" alone on a second line | Added an intentional line break ("dangerous recalls missed / — 22% fewer"); bumped the "before the FDA grade" text size | Final `submission/thumbnail.png` viewed; PASS |
| 12 | Original GIF frame framing showed a sliver of cut controls under the sticky header | `gifQueueView` now aligns the filter row below the header (`scrollBy -74`) before each queue frame | GIF frames viewed; PASS |

## Not verified / unresolved

- **Deployment** — not done; blocked on Aaron's host account and approval. Local production build is verified.
- **Repository publication** — local git history only; nothing pushed.
- **Exact Hugging Face dataset URL** — missing from the workspace; flagged in the packet and Workflow page. Must be confirmed from the project record before publishing.
- **Tablet width (768px)** — not visually captured (see §4).
- **Screen reader / Safari / Firefox** — not run (see §5 and tooling note).
- **Verified model internals** — the verified test's exact weights and model details are not in the workspace, so the demo scoring is honestly labeled illustrative; the packet does not claim to describe the test model.
- **Video** — not recorded. A timed script is provided in `submission/VIDEO_SCRIPT.md`; the GIF carries the motion proof.
