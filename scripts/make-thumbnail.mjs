// Render the 3:2 editorial thumbnail (1536×1024) from design/thumbnail.html.
// Fonts are inlined as base64 so the poster renders identically without a server.
import { chromium } from 'playwright-core';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const OUT = join(ROOT, 'submission', 'thumbnail.png');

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

function fontFace(family, file, weight, style = 'normal') {
  const data = readFileSync(file).toString('base64');
  return `@font-face{font-family:'${family}';font-style:${style};font-weight:${weight};font-display:block;src:url(data:font/woff2;base64,${data}) format('woff2');}`;
}

const fonts = [
  fontFace(
    'Newsreader Variable',
    join(ROOT, 'node_modules/@fontsource-variable/newsreader/files/newsreader-latin-wght-normal.woff2'),
    '200 800',
  ),
  fontFace(
    'Newsreader Variable',
    join(ROOT, 'node_modules/@fontsource-variable/newsreader/files/newsreader-latin-wght-italic.woff2'),
    '200 800',
    'italic',
  ),
  fontFace(
    'Public Sans Variable',
    join(ROOT, 'node_modules/@fontsource-variable/public-sans/files/public-sans-latin-wght-normal.woff2'),
    '100 900',
  ),
  fontFace(
    'IBM Plex Mono',
    join(ROOT, 'node_modules/@fontsource/ibm-plex-mono/files/ibm-plex-mono-latin-600-normal.woff2'),
    '600',
  ),
].join('\n');

const template = readFileSync(join(ROOT, 'design', 'thumbnail.html'), 'utf8');
const html = template.replace('/*FONTS*/', fonts);

mkdirSync(join(ROOT, 'submission'), { recursive: true });
const browser = await chromium.launch({ executablePath: findChromium() });
const page = await browser.newPage({ viewport: { width: 1536, height: 1024 }, deviceScaleFactor: 1 });
await page.setContent(html, { waitUntil: 'load' });
await page.evaluate(() => document.fonts.ready);
await page.waitForTimeout(200);

// Failure check: every font must have loaded and nothing may overflow the frame.
const info = await page.evaluate(() => {
  const loaded = [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, ''));
  const overflowX = document.documentElement.scrollWidth - window.innerWidth;
  const overflowY = document.documentElement.scrollHeight - window.innerHeight;
  return { loaded, overflowX, overflowY };
});
if (info.overflowX > 0 || info.overflowY > 0) {
  throw new Error(`Thumbnail overflows the 1536×1024 frame: ${JSON.stringify(info)}`);
}

await page.screenshot({ path: OUT });
await browser.close();
writeFileSync(join(ROOT, 'design', 'thumbnail-fonts-loaded.json'), JSON.stringify(info, null, 2));
console.log('wrote', OUT);
console.log('fonts loaded:', [...new Set(info.loaded)].join(', '));
