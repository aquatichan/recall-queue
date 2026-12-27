// Capture proof screenshots and GIF frames from the built site.
// Usage: node scripts/capture.mjs [baseUrl]
// Requires a running preview server (npm run preview) and a Chromium binary.
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const BASE = process.argv[2] ?? 'http://127.0.0.1:4283';
const ROOT = resolve(import.meta.dirname, '..');
const SHOTS = join(ROOT, 'submission', 'screenshots');
const TMP = join(ROOT, 'screenshots', '_tmp');

function findChromium() {
  if (process.env.CHROMIUM_PATH && existsSync(process.env.CHROMIUM_PATH)) return process.env.CHROMIUM_PATH;
  const cache = join(homedir(), 'Library', 'Caches', 'ms-playwright');
  if (!existsSync(cache)) throw new Error('Playwright browser cache not found; set CHROMIUM_PATH.');
  const dirs = readdirSync(cache)
    .filter((name) => name.startsWith('chromium_headless_shell-'))
    .sort()
    .reverse();
  for (const dir of dirs) {
    const candidate = join(cache, dir, 'chrome-headless-shell-mac-arm64', 'chrome-headless-shell');
    if (existsSync(candidate)) return candidate;
  }
  throw new Error('No chrome-headless-shell found; set CHROMIUM_PATH.');
}

const consoleIssues = [];
const browser = await chromium.launch({ executablePath: findChromium(), args: ['--hide-scrollbars'] });
const context = await browser.newContext({
  viewport: { width: 1440, height: 900 },
  deviceScaleFactor: 1,
  reducedMotion: 'reduce',
});
const page = await context.newPage();
page.on('console', (msg) => {
  if (msg.type() === 'error' || msg.type() === 'warning') consoleIssues.push(`[${msg.type()}] ${msg.text()}`);
});
page.on('pageerror', (err) => consoleIssues.push(`[pageerror] ${err.message}`));

const settle = async () => {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(180);
};

async function goto(hash) {
  await page.goto(`${BASE}/#${hash}`, { waitUntil: 'networkidle' });
  await settle();
}

async function resetSession() {
  await page.evaluate(() => sessionStorage.clear());
}

async function shot(name, options = {}) {
  const path = join(SHOTS, name);
  await page.mouse.move(2, 2);
  // Show the why-flagged card from its top; the card scrolls inside itself on desktop.
  await page.evaluate(() => {
    const detail = document.getElementById('notice-detail');
    if (detail) detail.scrollTop = 0;
  });
  await page.screenshot({ path, ...options });
  console.log('shot', name);
}

mkdirSync(SHOTS, { recursive: true });
mkdirSync(TMP, { recursive: true });

await goto('/');
await resetSession();
await goto('/');

// 01 — Today's Queue, cold open at 1440×900 (viewport) and full page.
await shot('01-todays-queue-desktop.png');

// 02 — Decision state: rank 1 reviewed, rank 2 escalated, window filter = Under 32 days.
await page.getByRole('button', { name: 'Mark reviewed' }).click(); // DEMO-04 -> reviewed
await page.getByRole('listbox').getByRole('option', { name: /Ventilators/ }).click();
await page.getByRole('button', { name: 'Escalate' }).click(); // DEMO-09 -> escalated
await page.getByLabel('Lead-time window', { exact: true }).selectOption('belowMedian');
await settle();
await page.locator('.active-filters').evaluate((el) => el.scrollIntoView({ block: 'start' }));
await page.evaluate(() => window.scrollBy(0, -112));
await settle();
await shot('02-queue-filtered-escalated-desktop.png');

// 02b — hero tray in arrival order (shows the dilution of both Class I demo notices).
await page.getByRole('button', { name: 'Clear filters' }).click();
await page.evaluate(() => window.scrollTo(0, 0));
await page.getByRole('button', { name: 'Arrival order' }).click();
await settle();
await shot('02b-hero-arrival-order.png');
await page.getByRole('button', { name: 'Queue order' }).click();

// 03 — Empty state (no matches) in the queue.
await page.getByLabel('Search notices', { exact: true }).fill('no such notice');
await settle();
await page.locator('.empty-state').evaluate((el) => el.scrollIntoView({ block: 'center' }));
await settle();
await shot('03-queue-empty-state-desktop.png');
await page.getByRole('button', { name: /Clear filters and show all/ }).click();
await resetSession();

// 04 — The Test (viewport + full page).
await goto('/test');
await shot('04-the-test-desktop.png');
await shot('04b-the-test-full.png', { fullPage: true });

// 05 — The Ablation (viewport + full page).
await goto('/ablation');
await shot('05-the-ablation-desktop.png');
await shot('05b-the-ablation-full.png', { fullPage: true });

// 06 — Workflow & Limits (viewport + full page).
await goto('/workflow');
await shot('06-workflow-limits-desktop.png');
await shot('06b-workflow-limits-full.png', { fullPage: true });

// 07 — 404.
await goto('/not-a-page');
await shot('07-not-found-desktop.png');

// Mobile screenshots at 390×844.
const mobile = await browser.newContext({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
  reducedMotion: 'reduce',
});
const mpage = await mobile.newPage();
mpage.on('console', (msg) => {
  if (msg.type() === 'error') consoleIssues.push(`[mobile console] ${msg.text()}`);
});
mpage.on('pageerror', (err) => consoleIssues.push(`[mobile pageerror] ${err.message}`));

async function gotoMobile(hash) {
  await mpage.goto(`${BASE}/#${hash}`, { waitUntil: 'networkidle' });
  await mpage.evaluate(() => document.fonts.ready);
  await mpage.waitForTimeout(180);
}

await gotoMobile('/');
await mpage.evaluate(() => sessionStorage.clear());
await gotoMobile('/');
await mpage.screenshot({ path: join(SHOTS, '08-todays-queue-mobile.png') });
// Full-page mobile captures are tall QA aids only; they stay out of submission/.
await mpage.screenshot({ path: join(TMP, 'mobile-full-home.png'), fullPage: true });

// Tap rank 1: the page scrolls to the why-flagged card on narrow screens.
await mpage.getByRole('listbox').scrollIntoViewIfNeeded();
await mpage.getByRole('listbox').getByRole('option', { name: /Infusion pumps/ }).click();
await mpage.waitForTimeout(500);
await mpage.screenshot({ path: join(SHOTS, '09-why-flagged-mobile.png') });

// Tap Mark reviewed inside the detail card.
await mpage.getByRole('button', { name: 'Mark reviewed' }).click();
await mpage.waitForTimeout(250);
await mpage.screenshot({ path: join(SHOTS, '09b-reviewed-mobile.png') });

await gotoMobile('/test');
await mpage.screenshot({ path: join(SHOTS, '10-the-test-mobile.png') });
await mpage.screenshot({ path: join(TMP, 'mobile-full-test.png'), fullPage: true });

// ---- GIF frames: queue click-through (captions are composited by scripts/make-gif.mjs) ----
const gif = await browser.newContext({
  viewport: { width: 1200, height: 750 },
  deviceScaleFactor: 1,
  reducedMotion: 'reduce',
});
const gpage = await gif.newPage();
await gpage.goto(`${BASE}/#/`, { waitUntil: 'networkidle' });
await gpage.evaluate(() => sessionStorage.clear());
await gpage.goto(`${BASE}/#/`, { waitUntil: 'networkidle' });
await gpage.evaluate(() => document.fonts.ready);
await gpage.waitForTimeout(250);

let frame = 0;
async function gifFrame() {
  frame += 1;
  const name = `frame-${String(frame).padStart(2, '0')}.png`;
  await gpage.mouse.move(2, 2);
  await gpage.evaluate(() => {
    const detail = document.getElementById('notice-detail');
    if (detail && window.matchMedia('(min-width: 1061px)').matches) detail.scrollTop = 0;
  });
  await gpage.screenshot({ path: join(TMP, name) });
  console.log('gif frame', name);
}

async function gifQueueView() {
  // Frame the filter row, result count, ranked list, and the top of the why-flagged card.
  await gpage.locator('.controls').evaluate((el) => el.scrollIntoView({ block: 'start' }));
  await gpage.evaluate(() => window.scrollBy(0, -74));
  await gpage.waitForTimeout(220);
}

await gifFrame(); // 1: cold open
await gifQueueView();
await gifFrame(); // 2: ranked queue with rank 1 open
await gpage.getByRole('listbox').getByRole('option', { name: /Ventilators/ }).click();
await gpage.waitForTimeout(260);
await gifFrame(); // 3: click rank 2 -> why-flagged card changes
await gpage.getByRole('button', { name: 'Mark reviewed' }).click();
await gpage.waitForTimeout(280);
await gifFrame(); // 4: mark reviewed -> progress + status change
await gpage.getByLabel('Status', { exact: true }).selectOption('unreviewed');
await gifQueueView();
await gifFrame(); // 5: Unreviewed filter -> 11 of 12, selection moves to rank 1
await gpage.getByLabel('Status', { exact: true }).selectOption('all');
await gifQueueView();
await gifFrame(); // 6: all statuses -> reviewed notice at rank 1

const manifest = { base: BASE, frames: frame, gifDir: TMP, consoleIssues };
writeFileSync(join(TMP, 'manifest.json'), JSON.stringify(manifest, null, 2));

console.log('console issues:', consoleIssues.length);
for (const issue of consoleIssues) console.log('  ', issue);

await browser.close();
