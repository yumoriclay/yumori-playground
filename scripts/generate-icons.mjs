// Renders the Yumori app icon SVG into the PNG sizes needed for the PWA.
// Usage: npm run icons   (requires Playwright + Chromium)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import { readFileSync, writeFileSync, copyFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const svg = readFileSync(join(root, 'scripts/yumori-icon.svg'), 'utf8');
const out = (p) => join(root, 'public', p);

const browser = await chromium.launch();
const page = await browser.newPage();
async function render(size, file, { round = false, padding = 0 } = {}) {
  await page.setViewportSize({ width: size, height: size });
  const inner = size - padding * 2;
  await page.setContent(`<html><body style="margin:0;background:transparent">
    <div style="width:${size}px;height:${size}px;display:grid;place-items:center;background:${padding ? '#ffe0ec' : 'transparent'};">
      <div style="width:${inner}px;height:${inner}px;border-radius:${round ? '22%' : '0'};overflow:hidden">${svg.replace('<svg ', `<svg width="${inner}" height="${inner}" `)}</div>
    </div></body></html>`);
  writeFileSync(out(file), await page.screenshot({ omitBackground: true, type: 'png' }));
}
await render(192, 'icons/icon-192.png', { round: true });
await render(512, 'icons/icon-512.png', { round: true });
await render(512, 'icons/icon-maskable-512.png', { padding: 0 });
await render(180, 'apple-touch-icon.png');
await browser.close();
copyFileSync(join(root, 'scripts/yumori-icon.svg'), out('favicon.svg'));
console.log('icons generated');
