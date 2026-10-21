#!/usr/bin/env node
// Contact sheet of a capture run: desktop steps + phone shots in one image, for the LOOK / reading pass.
// Usage: node contact.mjs <runDir> [--out sheet.jpg] [--steps 0,1,2,3] [--mobile 0,2]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(path.join(os.homedir(), '.claude/skills/web-motion-forensics/scripts/'));
const { chromium } = require('playwright');

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const dir = args.find((a, i) => !a.startsWith('--') && !['--out', '--steps', '--mobile'].includes(args[i - 1]));
if (!dir) { console.error('usage: node contact.mjs <runDir> [--out sheet.jpg] [--steps 0,1,2,3] [--mobile 0,2]'); process.exit(2); }
const out = opt('--out', path.join(dir, 'contact.jpg'));
const pick = (sub, prefix, list) => list.split(',').map((n) => path.join(dir, sub, `${prefix}${n.padStart(2, '0')}.jpg`)).filter((f) => fs.existsSync(f));
const desk = pick('shots', 'step-', opt('--steps', '0,1,2,3'));
const mob = pick('mobile', 'm-', opt('--mobile', '0,2'));
const img = (f, w) => `<img style="width:${w}px;border:1px solid #ccc" src="data:image/jpeg;base64,${fs.readFileSync(f).toString('base64')}">`;
const html = `<body style="margin:0;padding:10px;background:#fff;display:flex;gap:8px;align-items:flex-start;flex-wrap:wrap;width:1580px">
<div style="display:grid;grid-template-columns:repeat(2,560px);gap:8px">${desk.map((f) => img(f, 560)).join('')}</div>
<div style="display:flex;gap:8px">${mob.map((f) => img(f, 190)).join('')}</div></body>`;
const b = await chromium.launch({ channel: 'chrome' });
const p = await b.newPage({ viewport: { width: 1600, height: 900 } });
await p.setContent(html); await p.waitForTimeout(200);
await p.screenshot({ path: out, type: 'jpeg', quality: 72, fullPage: true });
await b.close();
console.log('wrote', out);
