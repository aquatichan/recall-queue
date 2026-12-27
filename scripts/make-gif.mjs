// Build submission/demo-queue.gif from the frames captured by scripts/capture.mjs.
// Captions are composed with the site's own Public Sans font in headless
// Chromium (this ffmpeg build has no drawtext filter), then ffmpeg encodes a
// looping GIF with one shared palette.
import { chromium } from 'playwright-core';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';

const ROOT = resolve(import.meta.dirname, '..');
const TMP = join(ROOT, 'screenshots', '_tmp');
const CAPTIONS = [
  '90 vs 116 Class I recalls missed out of 217. The queue below is illustrative.',
  'Ranked queue: top 15% (2 of 12) flagged. Rank 1 shows 41 days before FDA grade.',
  'Click rank 2: why-flagged phrases, explanations, and 27 days before grade.',
  'Mark reviewed: progress moves to 1 of 12 handled. Row, card, and meter update.',
  'Filter to Unreviewed: 11 of 12 shown. Selection moves to the next notice.',
  'Clear the filter: all 12 return. The reviewed state stays saved in this tab.',
];
const FRAME_SECONDS = 2.1;
const OUT = join(ROOT, 'submission', 'demo-queue.gif');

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

const frames = CAPTIONS.map((_, index) => join(TMP, `frame-${String(index + 1).padStart(2, '0')}.png`));
const missing = frames.filter((file) => !existsSync(file));
if (missing.length > 0) {
  console.error(`Missing frames: ${missing.join(', ')}. Run: node scripts/capture.mjs`);
  process.exit(1);
}

const fontData = readFileSync(
  join(ROOT, 'node_modules/@fontsource-variable/public-sans/files/public-sans-latin-wght-normal.woff2'),
).toString('base64');

mkdirSync(join(TMP, 'captioned'), { recursive: true });
const browser = await chromium.launch({ executablePath: findChromium() });
const page = await browser.newPage({ viewport: { width: 1200, height: 812 }, deviceScaleFactor: 1 });

const captioned = [];
for (let i = 0; i < frames.length; i += 1) {
  const image = readFileSync(frames[i]).toString('base64');
  const name = `cap-${String(i + 1).padStart(2, '0')}.png`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    @font-face{font-family:'Public Sans Variable';font-weight:100 900;src:url(data:font/woff2;base64,${fontData}) format('woff2');}
    *{box-sizing:border-box;margin:0;padding:0}
    html,body{width:1200px;height:812px;background:#16191d;overflow:hidden}
    img{display:block;width:1200px;height:750px}
    .bar{height:62px;background:#16191d;border-left:8px solid #0d5c63;display:flex;align-items:center;padding:0 24px;color:#f3efe6;font-family:'Public Sans Variable',sans-serif;font-weight:600;font-size:23px;line-height:1.2;letter-spacing:-0.005em;white-space:nowrap}
  </style></head><body><img src="data:image/png;base64,${image}" alt=""><div class="bar">${CAPTIONS[i]}</div></body></html>`;
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(60);
  const fit = await page.evaluate(() => {
    const bar = document.querySelector('.bar');
    return bar ? bar.scrollWidth - bar.clientWidth : 0;
  });
  if (fit > 0) throw new Error(`Caption ${i + 1} overflows its bar by ${fit}px`);
  const out = join(TMP, 'captioned', name);
  await page.screenshot({ path: out });
  captioned.push(out);
}
await page.close();
await browser.close();

const listFile = join(TMP, 'frames.txt');
const lines = [];
for (const file of captioned) {
  lines.push(`file '${file.replace(/'/g, "'\\''")}'`);
  lines.push(`duration ${FRAME_SECONDS}`);
}
lines.push(`file '${captioned[captioned.length - 1].replace(/'/g, "'\\''")}'`);
writeFileSync(listFile, `${lines.join('\n')}\n`);

mkdirSync(join(ROOT, 'submission'), { recursive: true });
execFileSync(
  'ffmpeg',
  [
    '-y',
    '-loglevel',
    'error',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    listFile,
    '-vf',
    'fps=10,scale=1100:-1:flags=lanczos,split[s0][s1];[s0]palettegen=max_colors=180:stats_mode=diff[p];[s1][p]paletteuse=dither=bayer:bayer_scale=3:diff_mode=rectangle',
    '-loop',
    '0',
    OUT,
  ],
  { stdio: 'inherit' },
);

const probe = execFileSync('ffprobe', [
  '-v',
  'error',
  '-show_entries',
  'stream=width,height,nb_frames',
  '-show_entries',
  'format=duration,size',
  '-of',
  'default=noprint_wrappers=1',
  OUT,
]).toString();
console.log(`wrote ${OUT}`);
console.log(probe.trim());
