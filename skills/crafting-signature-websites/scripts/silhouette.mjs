#!/usr/bin/env node
// Silhouette + set comparison sheet (criteria A4/A6): first screen of each URL, desktop and phone,
// once as rendered and once grey-scaled and blurred. Usage: node silhouette.mjs <url>... --out sheet.png
// Needs playwright (installed with web-motion-forensics/scripts) and a local Chrome.
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
const require = createRequire(path.join(os.homedir(), '.claude/skills/web-motion-forensics/scripts/'));
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const out = args.includes('--out') ? args[args.indexOf('--out') + 1] : 'silhouette.png';
const urls = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--out');
if (!urls.length) { console.error('usage: node silhouette.mjs <url>... [--out sheet.png]'); process.exit(2); }

const browser = await chromium.launch({ channel: 'chrome' });
const shot = async (url, mobile) => {
  const p = await browser.newPage(mobile ? { viewport: { width: 390, height: 844 }, isMobile: true } : { viewport: { width: 1440, height: 900 } });
  await p.goto(url, { waitUntil: 'networkidle' }); await p.waitForTimeout(2000);
  const b = (await p.screenshot({ type: 'jpeg', quality: 70 })).toString('base64'); await p.close(); return b;
};
const cells = [];
for (const u of urls) cells.push({ u, d: await shot(u, false), m: await shot(u, true) });
const img = (b, w, f = '') => `<img src="data:image/jpeg;base64,${b}" style="width:${w}px;${f}">`;
const sil = 'filter:grayscale(1) blur(6px) contrast(1.6)';
const html = `<body style="margin:0;padding:16px;background:#fff;font:14px sans-serif;display:grid;grid-template-columns:repeat(${urls.length},auto);gap:16px">
${cells.map((c) => `<div><div>${c.u}</div><div style="display:flex;gap:8px;align-items:start">${img(c.d, 480)}${img(c.m, 140)}</div>
<div style="display:flex;gap:8px;align-items:start;margin-top:8px">${img(c.d, 480, sil)}${img(c.m, 140, sil)}</div></div>`).join('')}</body>`;
const page = await browser.newPage({ viewport: { width: 660 * urls.length, height: 800 } });
await page.setContent(html); await page.waitForTimeout(300);
await page.screenshot({ path: out, fullPage: true });
await browser.close();
console.log('wrote', out);
