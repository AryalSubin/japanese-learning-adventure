// Renders the PWA icons (PNG) from an inline SVG design using the bundled
// Klee One font, via Playwright + the locally installed Chrome.
// Usage: npm run generate:icons
import { chromium } from '@playwright/test';
import { readFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const font = readFileSync(join(root, 'src/assets/fonts/klee-one-119-600-normal.woff2')).toString('base64');
const outDir = join(root, 'public/icons');
mkdirSync(outDir, { recursive: true });

/** A shu-red hanko seal with あ on washi paper. `safe` shrinks the seal into the maskable safe zone. */
const page = (size, { safe }) => `<!doctype html><html><head><style>
@font-face { font-family: 'Klee'; src: url(data:font/woff2;base64,${font}) format('woff2'); font-weight: 600; }
html, body { margin: 0; width: ${size}px; height: ${size}px; overflow: hidden; }
body { display: grid; place-items: center; background: #f6f0e2; }
.seal { width: ${safe ? 62 : 78}%; height: ${safe ? 62 : 78}%; border-radius: 22%; background: #c3352b; display: grid; place-items: center;
  box-shadow: inset 0 0 0 ${size * 0.025}px #9b2820; }
.seal span { font-family: 'Klee'; font-weight: 600; color: #fffcf5; font-size: ${size * (safe ? 0.42 : 0.53)}px; line-height: 1; transform: translateY(-3%); }
</style></head><body><div class="seal"><span>あ</span></div></body></html>`;

const targets = [
  { file: 'icon-192.png', size: 192, safe: false },
  { file: 'icon-512.png', size: 512, safe: false },
  { file: 'icon-maskable-512.png', size: 512, safe: true },
  { file: 'apple-touch-icon.png', size: 180, safe: false },
];

const browser = await chromium.launch({ channel: 'chrome' });
try {
  for (const t of targets) {
    const p = await browser.newPage({ viewport: { width: t.size, height: t.size } });
    await p.setContent(page(t.size, t), { waitUntil: 'load' });
    await p.evaluate(() => document.fonts.ready);
    await p.screenshot({ path: join(outDir, t.file), omitBackground: false });
    await p.close();
    console.log(`wrote public/icons/${t.file}`);
  }
} finally {
  await browser.close();
}
