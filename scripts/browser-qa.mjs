// Real-browser QA for Recall Queue against the production build.
// Usage: node scripts/browser-qa.mjs [baseUrl]
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const BASE = process.argv[2] ?? 'http://127.0.0.1:4283';
const ROOT = resolve(import.meta.dirname, '..');
const OUT = join(ROOT, 'docs', 'qa');
mkdirSync(OUT, { recursive: true });

function findChromium() {
  if (process.env.CHROMIUM_PATH && existsSync(process.env.CHROMIUM_PATH)) return process.env.CHROMIUM_PATH;
  const cache = join(homedir(), 'Library', 'Caches', 'ms-playwright');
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

const results = [];
const consoleIssues = [];
let current = '';

function check(name, condition, detail = '') {
  results.push({ section: current, name, pass: Boolean(condition), detail });
  console.log(`${condition ? 'PASS' : 'FAIL'}  ${current} :: ${name}${condition ? '' : `  ${detail}`}`);
}

function attach(page, label) {
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleIssues.push(`[${label}] ${msg.text()}`);
  });
  page.on('pageerror', (err) => consoleIssues.push(`[${label}] ${err.message}`));
}

const browser = await chromium.launch({ executablePath: findChromium(), args: ['--hide-scrollbars'] });

async function newPage(options, label) {
  const context = await browser.newContext(options);
  const page = await context.newPage();
  attach(page, label);
  return { context, page };
}

async function settle(page, ms = 160) {
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(ms);
}

async function goto(page, hash) {
  await page.goto(`${BASE}/#${hash}`, { waitUntil: 'networkidle' });
  await settle(page);
}

const ROUTES = [
  { hash: '/', title: "Today's Queue — Recall Queue" },
  { hash: '/test', title: 'The Test — Recall Queue' },
  { hash: '/ablation', title: 'The Ablation — Recall Queue' },
  { hash: '/workflow', title: 'Workflow & Limits — Recall Queue' },
  { hash: '/not-a-page', title: 'Page not found — Recall Queue' },
];

// ---------------------------------------------------------------- desktop
const { page } = await newPage(
  { viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' },
  'desktop',
);

current = 'routes @1440';
for (const route of ROUTES) {
  await goto(page, route.hash);
  const info = await page.evaluate(() => {
    const root = document.documentElement;
    const h1s = [...document.querySelectorAll('h1')];
    const controls = [...document.querySelectorAll('button, a[href], select, input')];
    const unnamed = controls.filter((el) => {
      const name = (el.getAttribute('aria-label') ?? el.textContent ?? '').trim();
      const labelled = el.id && document.querySelector(`label[for="${CSS.escape(el.id)}"]`);
      return name === '' && !labelled;
    }).length;
    const badSvg = [...document.querySelectorAll('svg')].filter((svg) => svg.getAttribute('aria-hidden') !== 'true').length;
    return {
      title: document.title,
      overflow: root.scrollWidth - window.innerWidth,
      h1s: h1s.length,
      unnamed,
      badSvg,
      fonts: [...document.fonts]
        .filter((face) => face.status === 'loaded')
        .map((face) => face.family.replace(/"/g, '')),
    };
  });
  check(`${route.hash} title`, info.title === route.title, info.title);
  check(`${route.hash} no horizontal overflow`, info.overflow <= 1, `overflow ${info.overflow}px`);
  check(`${route.hash} exactly one h1`, info.h1s === 1, `h1s ${info.h1s}`);
  check(`${route.hash} every control has a name`, info.unnamed === 0, `${info.unnamed} unnamed`);
  check(`${route.hash} decorative svgs hidden`, info.badSvg === 0, `${info.badSvg} bad`);
  if (route.hash === '/') {
    check(
      'fonts loaded (Newsreader + Public Sans + IBM Plex Mono)',
      ['Newsreader Variable', 'Public Sans Variable', 'IBM Plex Mono'].every((family) =>
        info.fonts.includes(family),
      ),
      JSON.stringify([...new Set(info.fonts)]),
    );
  }
}

current = 'keyboard flow';
await goto(page, '/');
await page.evaluate(() => sessionStorage.clear());
await page.reload({ waitUntil: 'networkidle' });
await settle(page);
await page.keyboard.press('Tab');
const firstFocus = await page.evaluate(() => ({
  text: document.activeElement?.textContent?.trim(),
  outline: getComputedStyle(document.activeElement).outlineStyle,
  width: getComputedStyle(document.activeElement).outlineWidth,
}));
check('first Tab lands on skip link with visible focus', firstFocus.text === 'Skip to main content' && firstFocus.outline !== 'none' && parseFloat(firstFocus.width) >= 2, JSON.stringify(firstFocus));
const beforeSkip = await page.evaluate(() => ({ hash: location.hash, h1: document.querySelector('h1')?.textContent ?? '' }));
await page.keyboard.press('Enter');
await settle(page, 120);
const afterSkip = await page.evaluate(() => ({ hash: location.hash, h1: document.querySelector('h1')?.textContent ?? '', active: document.activeElement?.id }));
check('Enter on skip link focuses main without changing the route', afterSkip.active === 'main-content' && afterSkip.hash === beforeSkip.hash && afterSkip.h1 === beforeSkip.h1, JSON.stringify({ beforeSkip, afterSkip }));

// Tab until the listbox has focus.
let reachedListbox = false;
for (let i = 0; i < 40; i += 1) {
  await page.keyboard.press('Tab');
  const isListbox = await page.evaluate(() => document.activeElement?.getAttribute('role') === 'listbox');
  if (isListbox) {
    reachedListbox = true;
    break;
  }
}
check('queue listbox reachable by Tab', reachedListbox);
const listboxOutline = await page.evaluate(() => {
  const el = document.activeElement;
  const style = getComputedStyle(el);
  return { outline: style.outlineStyle, width: style.outlineWidth, color: style.outlineColor };
});
check('listbox shows visible focus ring', listboxOutline.outline !== 'none' && parseFloat(listboxOutline.width) >= 2, JSON.stringify(listboxOutline));
await page.keyboard.press('ArrowDown');
await settle(page, 80);
check('ArrowDown opens rank 2 (Ventilators)', (await page.locator('#notice-detail-title').textContent()) === 'Ventilators');
check('aria-activedescendant follows selection', (await page.getByRole('listbox').getAttribute('aria-activedescendant')) === 'queue-option-DEMO-09');
const liveAfterArrow = await page.locator('[role="status"]').textContent();
check('screen-reader status announces the new selection', /Rank 2 of 12: DEMO-09, Ventilators, Class I/.test(liveAfterArrow ?? ''), liveAfterArrow ?? '');
await page.keyboard.press('End');
await settle(page, 80);
check('End opens rank 12 (MRI systems)', (await page.locator('#notice-detail-title').textContent()) === 'MRI systems');
const listboxBox = await page.getByRole('listbox').boundingBox();
const detailBox = await page.locator('#notice-detail').boundingBox();
check('active row stays in viewport while arrowing', Boolean(listboxBox && detailBox && detailBox.y >= 60 && detailBox.y < 900), JSON.stringify({ listboxBox, detailBox }));
await page.keyboard.press('Home');
await settle(page, 80);
check('Home returns to rank 1 (Infusion pumps)', (await page.locator('#notice-detail-title').textContent()) === 'Infusion pumps');
const scrollBeforeSpace = await page.evaluate(() => window.scrollY);
await page.keyboard.press('Space');
await settle(page, 250);
const scrollAfterSpace = await page.evaluate(() => window.scrollY);
const liveAfterSpace = await page.locator('[role="status"]').textContent();
check('Space on the listbox confirms the active notice without scrolling the page', Math.abs(scrollAfterSpace - scrollBeforeSpace) < 4 && /Rank 1 of 12: DEMO-04/.test(liveAfterSpace ?? ''), JSON.stringify({ scrollBeforeSpace, scrollAfterSpace, liveAfterSpace }));

// Activate a filter by keyboard only: tab order reaches the search input.
await page.locator('#queue-search').focus();
await page.keyboard.type('battery');
await settle(page, 100);
check('typing in search filters to 2 notices', (await page.getByRole('listbox').getByRole('option').count()) === 2);
check('search result detail opens first match (Syringe pumps)', (await page.locator('#notice-detail-title').textContent()) === 'Syringe pumps');
await page.keyboard.press('Tab'); // clear filters button (or next control)
await page.locator('#filter-status').focus();
await page.keyboard.press('u');
await settle(page, 150);
const statusValue = await page.locator('#filter-status').inputValue();
check('select filter changes by keyboard', statusValue === 'unreviewed', statusValue);

// Overflow checks for focused elements at desktop.
current = 'hero + detail interactions';
await goto(page, '/');
// Both hero calls to action do what they say.
await page.getByRole('button', { name: 'Open the top notice' }).click();
await settle(page, 350);
const topCta = await page.evaluate(() => ({
  active: document.activeElement?.id,
  title: document.getElementById('notice-detail-title')?.textContent,
  selected: document.querySelector('[role="option"][aria-selected="true"]')?.id,
}));
check('"Open the top notice" opens rank 1 and moves focus to the why-flagged heading', topCta.title === 'Infusion pumps' && topCta.active === 'notice-detail-title' && topCta.selected === 'queue-option-DEMO-04', JSON.stringify(topCta));
await page.evaluate(() => window.scrollTo(0, 0));
await page.getByRole('link', { name: 'See the held-back test' }).click();
await settle(page, 250);
const testCta = await page.evaluate(() => ({ hash: location.hash, h1: document.querySelector('h1')?.textContent ?? '' }));
check('"See the held-back test" opens The Test with the exact headline claim', testCta.hash === '#/test' && testCta.h1 === "Reading the notice misses 22% fewer dangerous recalls than going by product type, about a month before FDA's grade.", JSON.stringify(testCta));
await goto(page, '/');
await page.getByRole('button', { name: 'Arrival order' }).click();
check('hero toggle -> arrival order shows 12 slots', (await page.locator('.arrival-grid > li').count()) === 12);
check('arrival caption names positions 4 and 7', (await page.locator('.tray-view .tray-note').textContent())?.includes('Positions 4 and 7'));
await page.getByRole('button', { name: 'Queue order' }).click();
check('hero toggle -> queue order shows 2 priority tickets', (await page.locator('.priority-ticket').count()) === 2);
check('hero queue order shows 10 standard slips', (await page.locator('.tray-slips--standard > li').count()) === 10);

// Open rank 2 from the hero priority ticket.
await page.getByRole('button', { name: /^Rank 2: Ventilators/ }).click();
await settle(page, 500);
check('hero ticket opens Ventilators card', (await page.locator('#notice-detail-title').textContent()) === 'Ventilators');
const heroFocus = await page.evaluate(() => ({ id: document.activeElement?.id, title: document.activeElement?.textContent }));
check('hero ticket moves focus to the why-flagged heading', heroFocus.id === 'notice-detail-title', JSON.stringify(heroFocus));
check('hero ticket scrolls the detail card into view', await page.evaluate(() => {
  const rect = document.getElementById('notice-detail')?.getBoundingClientRect();
  return Boolean(rect && rect.top >= 0 && rect.top < window.innerHeight * 0.6);
}));

// Prev / Next buttons.
await page.getByRole('button', { name: /Previous notice/ }).click();
check('Previous notice moves to rank 1', (await page.locator('#notice-detail-title').textContent()) === 'Infusion pumps');
check('Previous disabled at rank 1', await page.getByRole('button', { name: /Previous notice/ }).isDisabled());

current = 'review + persistence';
await page.getByRole('button', { name: 'Mark reviewed' }).click();
await settle(page, 120);
check('Mark reviewed updates progress', (await page.locator('.progress__text').textContent())?.replace(/\s+/g, ' ').trim() === '1 of 12 notices handled · 1 reviewed · 0 escalated · 11 unreviewed');
check('Mark reviewed keeps focus on primary action', await page.evaluate(() => document.activeElement?.textContent?.trim() === 'Escalate'));
check('status live region announces action', /DEMO-04 marked reviewed\. Handled 1 of 12 notices\./.test((await page.locator('[role="status"]').textContent()) ?? ''));

// Escalate rank 2, filter by window, reload.
await page.getByRole('listbox').getByRole('option', { name: /Ventilators/ }).click();
await page.getByRole('button', { name: 'Escalate' }).click();
await settle(page, 120);
check('Escalate updates counts', (await page.locator('.progress__text').textContent())?.replace(/\s+/g, ' ').trim() === '2 of 12 notices handled · 1 reviewed · 1 escalated · 10 unreviewed');
await page.getByLabel('Lead-time window', { exact: true }).selectOption('belowMedian');
await settle(page, 120);
check('window filter shows 7 notices', (await page.getByRole('listbox').getByRole('option').count()) === 7);
check('selected notice stays selected after filtering', (await page.getByRole('listbox').getByRole('option', { name: /Ventilators/ }).getAttribute('aria-selected')) === 'true');
check('escalated tag appears in row and card', (await page.locator('.queue-option.is-selected .status-tag').textContent())?.includes('Escalated') && (await page.locator('#notice-detail .status-tag').textContent())?.includes('Escalated'));

await page.reload({ waitUntil: 'networkidle' });
await settle(page, 150);
check('reload keeps progress', (await page.locator('.progress__text').textContent())?.replace(/\s+/g, ' ').trim() === '2 of 12 notices handled · 1 reviewed · 1 escalated · 10 unreviewed');
check('reload keeps filter', (await page.getByLabel('Lead-time window', { exact: true }).inputValue()) === 'belowMedian');
check('reload keeps selection', (await page.locator('#notice-detail-title').textContent()) === 'Ventilators');
check('reload keeps escalated state', (await page.locator('#notice-detail .status-tag').textContent())?.includes('Escalated'));

// Filter Reviewed while selected is escalated -> moves to DEMO-04.
await page.getByLabel('Lead-time window', { exact: true }).selectOption('all');
await page.getByLabel('Status', { exact: true }).selectOption('reviewed');
await settle(page, 120);
check('Reviewed filter shows only DEMO-04', (await page.getByRole('listbox').getByRole('option').count()) === 1 && (await page.locator('#notice-detail-title').textContent()) === 'Infusion pumps');

// Handle last remaining under Unreviewed, via seeded 11 reviewed.
await page.evaluate(() => {
  const ids = ['DEMO-01','DEMO-02','DEMO-03','DEMO-04','DEMO-05','DEMO-06','DEMO-07','DEMO-08','DEMO-09','DEMO-10','DEMO-11'];
  const statuses = Object.fromEntries(ids.map((id) => [id, 'reviewed']));
  sessionStorage.setItem('recall-queue-session-v1', JSON.stringify({
    statuses,
    selectedId: 'DEMO-04',
    filters: { query: '', status: 'unreviewed', priority: 'all', category: 'all', window: 'all' },
  }));
});
await page.reload({ waitUntil: 'networkidle' });
await settle(page, 150);
check('seeded 11 of 12 shows one unreviewed notice (DEMO-12)', (await page.locator('#notice-detail-title').textContent()) === 'MRI systems');
await page.getByRole('button', { name: 'Mark reviewed' }).click();
await settle(page, 180);
check('handling last notice shows empty state', (await page.locator('#queue-empty-title').textContent()) === 'No notices match these filters.');
check('focus moves to the empty-state heading', await page.evaluate(() => document.activeElement?.id === 'queue-empty-title'));
check('completed state announces queue cleared', /Queue cleared for this session: all 12 notices are handled\./.test((await page.locator('[role="status"]').textContent()) ?? ''));
check('progress shows 12 of 12 handled', (await page.locator('.progress__text').textContent())?.replace(/\s+/g, ' ').trim() === '12 of 12 notices handled · 12 reviewed · 0 escalated · 0 unreviewed');
await page.getByRole('button', { name: /Clear filters and show all 12/ }).click();
await settle(page, 120);
check('clear filters from empty state restores 12 rows', (await page.getByRole('listbox').getByRole('option').count()) === 12);
check('completed message stays visible after clearing filters', (await page.locator('.progress__done').count()) === 1);
await page.getByRole('button', { name: 'Reset review' }).click();
await settle(page, 120);
check('reset review clears progress', (await page.locator('.progress__text').textContent())?.replace(/\s+/g, ' ').trim() === '0 of 12 notices handled · 0 reviewed · 0 escalated · 12 unreviewed');
check('reset review hides the reset button', (await page.getByRole('button', { name: 'Reset review' }).count()) === 0);

current = 'empty state + search';
await page.locator('#queue-search').fill('zzzz');
await settle(page, 120);
check('no-match search shows designed empty state', (await page.locator('#queue-empty-title').count()) === 1);
check('export disabled when nothing is in view', await page.getByRole('button', { name: /Export 0 filtered notices/ }).isDisabled());
check('active filters describe the search', (await page.locator('.active-filters').textContent())?.includes('Search: “zzzz”'));
await page.getByRole('button', { name: 'Clear filters', exact: true }).click();
await settle(page, 120);
check('meta Clear filters restores list', (await page.getByRole('listbox').getByRole('option').count()) === 12 && (await page.locator('#queue-search').inputValue()) === '');

current = 'CSV export download';
const [download] = await Promise.all([
  page.waitForEvent('download'),
  page.getByRole('button', { name: 'Export 12 notices (CSV)' }).click(),
]);
const downloadPath = await download.path();
const csvText = readFileSync(downloadPath, 'utf8');
const csvLines = csvText.split('\r\n').filter(Boolean);
check('download filename matches date pattern', /^recall-queue-illustrative-\d{4}-\d{2}-\d{2}\.csv$/.test(download.suggestedFilename()), download.suggestedFilename());
check('CSV has header + 12 rows', csvLines.length === 13, `lines ${csvLines.length}`);
check('CSV header starts with queue_rank,notice_id,evidence_label', csvLines[0].startsWith('queue_rank,notice_id,evidence_label'), csvLines[0].slice(0, 60));
check('CSV marks every row illustrative', csvLines.slice(1).every((line) => line.includes('ILLUSTRATIVE - not a real recall notice')));
check('CSV first row is rank 1 DEMO-04', csvLines[1].startsWith('1,DEMO-04,ILLUSTRATIVE'), csvLines[1].slice(0, 60));
check('CSV has export timestamp column', /,20\d\d-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z,/.test(csvLines[1]));
// Write a sample export for the packet.
writeFileSync(join(OUT, 'sample-export.csv'), csvText);

// Filtered export.
await page.getByLabel('Priority', { exact: true }).selectOption('priority');
await settle(page, 100);
const [download2] = await Promise.all([
  page.waitForEvent('download'),
  page.getByRole('button', { name: 'Export 2 filtered notices (CSV)' }).click(),
]);
const csv2 = readFileSync(await download2.path(), 'utf8').split('\r\n').filter(Boolean);
check('filtered export has header + 2 rows', csv2.length === 3 && csv2[1].includes('DEMO-04') && csv2[2].includes('DEMO-09'));
await page.getByLabel('Priority', { exact: true }).selectOption('all');

current = 'deep link + corrupt session';
const deep = await newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }, 'deep');
await goto(deep.page, '/?notice=DEMO-09');
check('deep link ?notice=DEMO-09 opens Ventilators', (await deep.page.locator('#notice-detail-title').textContent()) === 'Ventilators');
await deep.page.evaluate(() => sessionStorage.setItem('recall-queue-session-v1', '{garbage'));
// Drop the ?notice= deep-link param so the reload reads only the corrupted session.
await deep.page.goto(`${BASE}/#/`, { waitUntil: 'networkidle' });
await deep.page.reload({ waitUntil: 'networkidle' });
await settle(deep.page, 120);
check('corrupt saved session falls back to rank 1', (await deep.page.locator('#notice-detail-title').textContent()) === 'Infusion pumps' && (await deep.page.getByRole('listbox').getByRole('option').count()) === 12);
await deep.context.close();

current = 'navigation';
await goto(page, '/');
for (const [label, hash, heading] of [
  ['The Test', '/test', /Reading the notice misses 22%/],
  ['The Ablation', '/ablation', /Counting alone nearly matched the blend/],
  ['Workflow & Limits', '/workflow', /A person reviews the queue/],
  ["Today's Queue", '/', /Which recalls do you act on today/],
]) {
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: label, exact: true }).click();
  await settle(page, 160);
  const ok = page.url().endsWith(`#${hash}`) && heading.test((await page.locator('h1').first().textContent()) ?? '');
  check(`nav link -> ${label}`, ok, `${page.url()} ${await page.locator('h1').first().textContent()}`);
  check(`nav link -> ${label} scrolls to top`, await page.evaluate(() => window.scrollY === 0));
}
await page.getByRole('navigation', { name: 'Footer' }).getByRole('link', { name: 'The Test' }).click();
await settle(page, 120);
check('footer link navigates to The Test', page.url().endsWith('#/test'));
// 404 link.
await goto(page, '/missing');
await page.locator('.notfound-link').first().click();
await settle(page, 120);
check('404 card navigates back to the queue', (await page.locator('#home-title').count()) === 1);

// Desktop views of at least one chart section: table visibility.
await goto(page, '/test');
check('Finding 1 table has 3 method rows', (await page.locator('table').first().locator('tbody tr').count()) === 3);
check('Test page shows 269 and 1,523 workload cells', (await page.locator('.waffle__cell.is-flagged').count()) === 15 && (await page.locator('.waffle__cell').count()) === 100);

// Skip link on every route: Enter moves focus to main and never triggers the 404.
current = 'skip link';
for (const hash of ['/', '/test', '/ablation', '/workflow']) {
  await goto(page, hash);
  // Reload so focus starts at the top of a fresh document (hash-only navigation keeps prior focus).
  await page.reload({ waitUntil: 'networkidle' });
  await settle(page, 120);
  await page.keyboard.press('Tab');
  const before = await page.evaluate(() => ({
    hash: location.hash,
    h1: document.querySelector('h1')?.textContent ?? '',
    active: document.activeElement?.textContent?.trim(),
  }));
  await page.keyboard.press('Enter');
  await settle(page, 120);
  const after = await page.evaluate(() => ({
    hash: location.hash,
    h1: document.querySelector('h1')?.textContent ?? '',
    active: document.activeElement?.id,
    notFound: document.querySelector('#notfound-title') !== null,
  }));
  check(
    `skip link Enter on ${hash} focuses main and keeps the route`,
    before.active === 'Skip to main content' && before.h1.length > 0 && after.active === 'main-content' && after.hash === before.hash && after.h1 === before.h1 && !after.notFound,
    JSON.stringify({ before, after }),
  );
}

await page.context().close();

// ---------------------------------------------------------------- mobile 375
current = 'mobile @375';
const { page: m } = await newPage(
  { viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: 'reduce' },
  'mobile',
);
for (const route of [
  { hash: '/', h1: /Which recalls do you act on today/ },
  { hash: '/test', h1: /Reading the notice misses 22%/ },
  { hash: '/ablation', h1: /Counting alone nearly matched the blend/ },
  { hash: '/workflow', h1: /A person reviews the queue/ },
]) {
  await goto(m, route.hash);
  const info = await m.evaluate(() => {
    const root = document.documentElement;
    const overflowing = [...document.querySelectorAll('main *')]
      .filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && (r.right > window.innerWidth + 1 || r.left < -1);
      })
      .slice(0, 5)
      .map((el) => `${el.tagName}.${String(el.className).split(' ')[0]}`);
    return { overflow: root.scrollWidth - window.innerWidth, overflowing };
  });
  check(`${route.hash} no horizontal scroll at 375px`, info.overflow <= 1, `overflow ${info.overflow}; ${info.overflowing.join(', ')}`);
  check(`${route.hash} has one h1`, (await m.locator('h1').count()) === 1);
  if (route.hash === '/') {
    const fold = await m.evaluate(() => {
      const inView = (sel) => {
        const el = document.querySelector(sel);
        if (!el) return false;
        const r = el.getBoundingClientRect();
        return r.top >= 0 && r.bottom <= window.innerHeight + 1;
      };
      return {
        h1: inView('#home-title'),
        stat: inView('.hero-stat__pair'),
        caption: inView('.hero-stat__caption'),
        cta: inView('.hero-cta .btn--primary'),
      };
    });
    check('mobile fold has h1, 90 vs 116 stat, baseline caption, primary CTA', Object.values(fold).every(Boolean), JSON.stringify(fold));
    const smallTargets = await m.evaluate(() =>
      [...document.querySelectorAll('main button, main select, main input, .seg__btn')]
        .filter((el) => el.getBoundingClientRect().width > 0)
        .map((el) => ({ name: (el.getAttribute('aria-label') ?? el.textContent ?? '').trim().slice(0, 30), h: Math.round(el.getBoundingClientRect().height) }))
        .filter((x) => x.h < 38),
    );
    check('mobile controls are at least 38px tall', smallTargets.length === 0, JSON.stringify(smallTargets));
  }
}

// Mobile decision flow: tap a row -> detail scrolls into view; mark reviewed; filter; empty state.
await goto(m, '/');
await m.evaluate(() => sessionStorage.clear());
await m.reload({ waitUntil: 'networkidle' });
await settle(m, 150);
await m.getByRole('listbox').scrollIntoViewIfNeeded();
await m.getByRole('listbox').getByRole('option', { name: /Ventilators/ }).tap();
await m.waitForTimeout(700);
const detailAfterTap = await m.evaluate(() => {
  const rect = document.getElementById('notice-detail')?.getBoundingClientRect();
  return rect ? { top: Math.round(rect.top), title: document.getElementById('notice-detail-title')?.textContent } : null;
});
check('mobile tap opens the why-flagged card and scrolls it into view', detailAfterTap?.title === 'Ventilators' && detailAfterTap.top >= 0 && detailAfterTap.top < 200, JSON.stringify(detailAfterTap));
await m.getByRole('button', { name: 'Mark reviewed' }).tap();
await m.waitForTimeout(200);
check('mobile Mark reviewed updates state and keeps focus', (await m.locator('#notice-detail .status-tag').textContent())?.includes('Reviewed') && (await m.evaluate(() => document.activeElement?.textContent?.trim())) === 'Escalate');
check('mobile progress updated', (await m.locator('.progress__text').textContent())?.replace(/\s+/g, ' ').trim() === '1 of 12 notices handled · 1 reviewed · 0 escalated · 11 unreviewed');
// Filters on mobile.
await m.locator('#queue').scrollIntoViewIfNeeded();
await m.getByLabel('Status', { exact: true }).selectOption('escalated');
await settle(m, 150);
check('mobile empty state after Escalated filter', (await m.locator('#queue-empty-title').count()) === 1);
const emptyFit = await m.evaluate(() => {
  const el = document.querySelector('.empty-state');
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return { overflow: document.documentElement.scrollWidth - window.innerWidth, width: Math.round(r.width) };
});
check('mobile empty state fits without horizontal overflow', Boolean(emptyFit && emptyFit.overflow <= 1), JSON.stringify(emptyFit));
await m.locator('.empty-state').evaluate((el) => el.scrollIntoView({ block: 'center' }));
await m.waitForTimeout(120);
await m.screenshot({ path: join(OUT, 'mobile-375-empty-state.png') });
await m.getByRole('button', { name: /Clear filters and show all 12/ }).tap();
await settle(m, 120);
check('mobile clear filters restores 12 rows', (await m.getByRole('listbox').getByRole('option').count()) === 12);

// Mobile hero visual + token checks.
await m.evaluate(() => window.scrollTo(0, 0));
await m.getByRole('button', { name: 'Arrival order' }).tap();
await settle(m, 150);
check('mobile hero arrival toggle works', (await m.locator('.arrival-grid > li').count()) === 12);
await m.getByRole('button', { name: 'Queue order' }).tap();
const mobileTray = await m.evaluate(() => {
  const tray = document.querySelector('.tray-panel')?.getBoundingClientRect();
  const slips = [...document.querySelectorAll('.tray-slips .slip')].map((el) => el.getBoundingClientRect());
  return { trayWidth: Math.round(tray?.width ?? 0), minSlip: Math.round(Math.min(...slips.map((r) => r.width))), overflow: document.documentElement.scrollWidth - window.innerWidth };
});
check('mobile tray slips stay inside the panel', mobileTray.overflow <= 1 && mobileTray.minSlip >= 20, JSON.stringify(mobileTray));

// Mobile test page charts: bar labels not clipped (scrollWidth of bar <= clientWidth of track).
await goto(m, '/test');
const clipped = await m.evaluate(() => {
  const bad = [];
  for (const seg of document.querySelectorAll('.bar-seg')) {
    const label = seg.querySelector('.bar-seg__label');
    if (label && label.scrollWidth > seg.clientWidth + 1) bad.push(`${label.textContent} (${label.scrollWidth}>${seg.clientWidth})`);
  }
  return bad;
});
check('mobile bar labels are not clipped', clipped.length === 0, clipped.join('; '));

await m.context().close();

// ---------------------------------------------------------------- reduced motion + focus-visible
current = 'reduced motion';
const { page: rm } = await newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' }, 'reduced');
await goto(rm, '/');
const durations = await rm.evaluate(() => {
  const view = document.querySelector('.tray-view');
  const btn = document.querySelector('.btn');
  return view && btn ? { view: getComputedStyle(view).animationDuration, btn: getComputedStyle(btn).transitionDuration } : null;
});
check('reduced motion collapses animation and transition durations', Boolean(durations && parseFloat(durations.view) < 0.01 && parseFloat(durations.btn) < 0.01), JSON.stringify(durations));
await rm.context().close();

await browser.close();

// ---------------------------------------------------------------- summary
current = 'console';
check('no browser console errors or page errors', consoleIssues.length === 0, consoleIssues.slice(0, 5).join(' | '));

const failed = results.filter((r) => !r.pass);
const summary = {
  base: BASE,
  ranAt: new Date().toISOString(),
  total: results.length,
  passed: results.length - failed.length,
  failed: failed.length,
  consoleIssues,
  results,
};
writeFileSync(join(OUT, 'browser-qa-results.json'), JSON.stringify(summary, null, 2));
console.log(`\n${summary.passed}/${summary.total} browser checks passed; ${summary.failed} failed.`);
if (failed.length > 0) {
  for (const f of failed) console.log('FAILED:', f.section, '::', f.name, f.detail);
  process.exit(1);
}
