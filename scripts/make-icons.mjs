// Génère public/icon.svg puis les PNG (192, 512, maskable, apple-touch) avec Playwright.
// Usage : node scripts/make-icons.mjs
import { writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const colors = ['#ec4647', '#257de0', '#6a4ce2', '#f47230', '#008a17'];
const fills = [0.95, 0.75, 0.85, 0.6, 0.8];

function wedge(cx, cy, r0, r1, a0, a1) {
  const p = (r, a) => [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  const [x0, y0] = p(r1, a0), [x1, y1] = p(r1, a1), [x2, y2] = p(r0, a1), [x3, y3] = p(r0, a0);
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r1} ${r1} 0 ${large} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}A${r0} ${r0} 0 ${large} 0 ${x3.toFixed(2)} ${y3.toFixed(2)}Z`;
}

function svg({ pad = 0, rounded = true } = {}) {
  const size = 512, c = 256, r0 = 62 - pad * 0.2, rMax = 190 - pad;
  const step = (2 * Math.PI) / 5, gap = 0.09;
  let paths = '';
  colors.forEach((col, i) => {
    const a0 = -Math.PI / 2 + i * step + gap / 2, a1 = a0 + step - gap;
    const r1 = r0 + (rMax - r0) * fills[i];
    paths += `<path d="${wedge(c, c, r0, rMax, a0, a1)}" fill="${col}" opacity=".22"/>`;
    paths += `<path d="${wedge(c, c, r0, r1, a0, a1)}" fill="${col}"/>`;
  });
  const bg = rounded ? `<rect width="512" height="512" rx="116" fill="#15161a"/>` : `<rect width="512" height="512" fill="#15161a"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">${bg}${paths}<circle cx="256" cy="256" r="${r0 - 14}" fill="#f4f3ef"/></svg>`;
}

writeFileSync('public/icon.svg', svg());
const { chromium } = require('playwright');
const browser = await chromium.launch();
const page = await browser.newPage();
async function png(markup, px, out) {
  await page.setViewportSize({ width: px, height: px });
  await page.setContent(`<html><body style="margin:0;background:transparent">${markup.replace('<svg ', `<svg width="${px}" height="${px}" `)}</body></html>`);
  await page.screenshot({ path: out, omitBackground: true, clip: { x: 0, y: 0, width: px, height: px } });
}
await png(svg(), 192, 'public/icon-192.png');
await png(svg(), 512, 'public/icon-512.png');
await png(svg({ pad: 50, rounded: false }), 512, 'public/icon-maskable-512.png');
await png(svg({ rounded: false }), 180, 'public/apple-touch-icon.png');
await browser.close();
console.log('icônes générées');
