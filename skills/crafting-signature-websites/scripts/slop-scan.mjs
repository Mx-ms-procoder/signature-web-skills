#!/usr/bin/env node
// Source scanner for AI-default tells (criterion A1/A5/B2). Exit 1 if any P0/P1 is found.
// Usage: node slop-scan.mjs <dir|file>... [--json] [--min P1]
// Ignore one rule for a file with a comment anywhere in it: slop-ok: RULE_ID (reason)
// ponytail: regex over source, not a CSS parser. It sees declarations, not the rendered page;
// palette weight, rhythm and silhouette still need the LOOK protocol.
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const json = args.includes('--json');
const min = args.includes('--min') ? args[args.indexOf('--min') + 1] : 'P2';
const targets = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--min');
if (!targets.length) { console.error('usage: node slop-scan.mjs <dir|file>... [--json] [--min P1]'); process.exit(2); }

const files = [];
const walk = (p) => {
  const st = fs.statSync(p);
  if (st.isDirectory()) { for (const f of fs.readdirSync(p)) if (!/^(node_modules|vendor|\.)/.test(f)) walk(path.join(p, f)); }
  else if (/\.(html?|css|m?js|jsx|tsx|vue|svelte)$/.test(p) && !/\.min\.|three\.module/.test(p)) files.push(p);
};
targets.forEach(walk);

const hue = (hex) => {
  let h = hex.replace('#', ''); if (h.length === 3) h = [...h].map((c) => c + c).join('');
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16) / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  if (!d) return { h: 0, s: 0, l };
  const s = d / (1 - Math.abs(2 * l - 1));
  const hh = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: (hh * 60 + 360) % 360, s, l };
};
const hexes = (s) => (s.match(/#[0-9a-f]{6}\b|#[0-9a-f]{3}\b/gi) || []).map(hue);
const count = (s, re) => (s.match(re) || []).length;

// [id, severity, label, test(src, all) -> truthy | detail string]
const RULES = [
  ['C1', 'P0', 'purple/indigo gradient', (s) => (s.match(/(linear|radial|conic)-gradient\([^;]*\)/gi) || []).some((g) => hexes(g).some((c) => c.h >= 235 && c.h <= 290 && c.s > 0.35))],
  ['C2', 'P0', 'gradient-filled text (background-clip: text)', (s) => /background-clip\s*:\s*text/i.test(s)],
  ['C3', 'P1', 'indigo/violet primary accent (Tailwind indigo family)', (s) => /--(accent|primary|brand)[\w-]*\s*:\s*#(4f46e5|6366f1|7c3aed|8b5cf6|5b21b6|4338ca)/i.test(s)],
  ['C4', 'P1', 'cream background + terracotta accent (second-order default)', (s) => { const c = hexes(s); return c.some((x) => x.l > 0.9 && x.h >= 20 && x.h <= 50 && x.s > 0.15) && c.some((x) => x.h >= 5 && x.h <= 25 && x.s > 0.4 && x.l > 0.25 && x.l < 0.65); }],
  ['C5', 'P1', 'near-black + single acid green signal (second-order default)', (s) => { const c = hexes(s); return c.some((x) => x.l < 0.08) && c.some((x) => x.h >= 65 && x.h <= 140 && x.s > 0.8 && x.l > 0.45); }],
  ['T1', 'P0', 'default UI font as primary face (Inter/Roboto/Arial/system-ui/Helvetica)', (s) => /font-family\s*:\s*["']?(Inter|Roboto|Arial|Helvetica|system-ui|-apple-system|ui-sans-serif)\b/i.test(s)],
  ['T2', 'P1', 'tasteful-default free font (Space Grotesk, Geist, Instrument Serif, Fraunces, Playfair, DM Sans, Manrope, Outfit, Plus Jakarta)', (s) => (s.match(/font-family\s*:[^;]*(Space Grotesk|Geist|Instrument Serif|Fraunces|Playfair|DM Sans|Manrope|Outfit|Plus Jakarta)/i) || [])[1]],
  ['T3', 'P1', 'font named in CSS but never loaded', (s, all) => { const loaded = new Set([...all.matchAll(/@font-face\s*{[^}]*font-family\s*:\s*["']?([^;"']+)/gi)].map((m) => m[1].trim().toLowerCase())); const generic = /^(serif|sans-serif|monospace|cursive|system-ui|inherit|initial|ui-\w+|-apple-system|georgia|times new roman|courier new|menlo|consolas|segoe ui|arial|helvetica)$/i; const used = [...s.matchAll(/font-family\s*:\s*([^;}]+)/gi)].map((m) => m[1].split(',')[0].replace(/["']/g, '').trim()).filter((f) => f && !generic.test(f) && !f.startsWith('var(')); const miss = used.find((f) => !loaded.has(f.toLowerCase())); return miss || false; }],
  ['T4', 'P1', 'tracked uppercase eyebrow label used repeatedly', (s) => count(s, /text-transform\s*:\s*uppercase[^}]*letter-spacing\s*:\s*\.?(0?\.(0[8-9]|[1-9])|[1-9])\d*em|letter-spacing\s*:\s*\.?(0?\.(0[8-9]|[1-9])|[1-9])\d*em[^}]*text-transform\s*:\s*uppercase/gi) >= 2],
  ['L1', 'P0', 'pill badge (Neu/New/Beta) above headline', (s) => /<(span|div|p|a)[^>]*class="[^"]*(badge|pill|chip|eyebrow-pill)[^"]*"[^>]*>[^<]*(<[^>]+>)?\s*(neu|new|beta|jetzt|now)/i.test(s)],
  ['L2', 'P1', 'three equal columns (the 3-card feature grid)', (s) => /grid-template-columns\s*:\s*repeat\(\s*3\s*,\s*(1fr|minmax)/i.test(s)],
  ['L3', 'P1', 'centered hero', (s) => /\.hero[\w-]*\s*{[^}]*text-align\s*:\s*center/i.test(s)],
  ['L4', 'P1', 'stat cards / KPI row (number + label tiles)', (s) => /class="[^"]*\b(stats?|kpis?|facts|metrics|numbers)\b/i.test(s) && /<strong>[^<]*\d/.test(s)],
  ['L5', 'P2', 'fake browser window dots', (s) => /class="[^"]*(window-dots|traffic-lights|dots)\b/i.test(s)],
  ['K1', 'P1', 'blur/glass on several components', (s) => count(s, /backdrop-filter\s*:\s*blur/gi) >= 2],
  ['K2', 'P2', 'one big radius everywhere (≥5 uses of the same radius ≥12px)', (s) => { const m = {}; for (const [, v] of s.matchAll(/border-radius\s*:\s*(\d+)px/gi)) if (+v >= 12) m[v] = (m[v] || 0) + 1; return Object.values(m).some((n) => n >= 5); }],
  ['K3', 'P0', 'emoji used as icons', (s) => /<(span|i|div)[^>]*>\s*\p{Extended_Pictographic}\s*<\//u.test(s)],
  ['K4', 'P1', 'missing visible focus style', (s, all, f) => /\.html?$/.test(f) && /<(a|button|input)\b/i.test(s) && !/:focus(-visible)?\s*[,{]/.test(all)],
  ['M1', 'P0', 'animation without prefers-reduced-motion handling', (s, all) => /(@keyframes|transition\s*:|animate\(|requestAnimationFrame|gsap\.)/.test(s) && !/prefers-reduced-motion/.test(all)],
  ['M2', 'P1', 'count-up numbers', (s) => /data-count(up|-to)?=|countUp|CountUp/.test(s)],
  ['M3', 'P1', 'same generic reveal on everything (data-reveal/fade-up ≥ 6×)', (s) => count(s, /data-(reveal|aos|animate)|class="[^"]*\b(fade-up|reveal)\b/gi) >= 6],
  ['M4', 'P2', 'bounce/elastic easing', (s) => /(bounce|elastic|back\.out)\(|cubic-bezier\([^)]*,\s*1\.[3-9]/i.test(s)],
  ['W1', 'P1', 'stock marketing words', (s) => (s.match(/\b(nahtlos\w*|seamless\w*|elevate\w*|revolution\w*|innovativ\w*|maßgeschneidert\w*|ganzheitlich\w*|auf Augenhöhe|Mehrwert|mit Leidenschaft|next level|unlock|empower\w*|cutting-edge|game.?changer|state of the art)\b/i) || [])[0]],
  ['W2', 'P1', 'generic CTA label', (s) => (s.match(/>\s*(Jetzt starten|Get started|Mehr erfahren|Learn more|Kostenlos testen|Jetzt loslegen|Start now)\s*</i) || [])[1]],
  ['W3', 'P1', '"not just X, it\'s Y" construction', (s) => /(nicht nur|not just)[^.<]{2,40}(sondern|it'?s|but)/i.test(s)],
  ['W4', 'P2', 'arrow glued to CTA text', (s) => />[^<]{2,30}\s(→|->|&rarr;)\s*</.test(s)],
  ['W5', 'P2', 'meta strings "A · B · C" used ≥3×', (s) => count(s, /\w+ · \w+ · \w+/g) >= 3],
  ['P1', 'P0', 'unsourced social proof (ratings/review counts/testimonials)', (s) => /\d[,.]\d\s*\/\s*5|\d+\s*(Google-)?(Bewertungen|reviews|Rezensionen)|class="[^"]*testimonial/i.test(s)],
];

const rank = { P0: 0, P1: 1, P2: 2 };
const all = files.map((f) => fs.readFileSync(f, 'utf8')).join('\n');
const findings = [];
for (const f of files) {
  const src = fs.readFileSync(f, 'utf8');
  const ok = new Set([...src.matchAll(/slop-ok:\s*([A-Z]\d)/g)].map((m) => m[1]));
  for (const [id, sev, label, test] of RULES) {
    if (ok.has(id) || rank[sev] > rank[min]) continue;
    let hit; try { hit = test(src, all, f); } catch { hit = false; }
    if (hit) findings.push({ id, sev, label, file: path.relative(process.cwd(), f), detail: typeof hit === 'string' ? hit : '' });
  }
}
findings.sort((a, b) => rank[a.sev] - rank[b.sev]);
if (json) console.log(JSON.stringify(findings, null, 2));
else {
  for (const x of findings) console.log(`${x.sev} ${x.id} ${x.label}${x.detail ? ` [${x.detail}]` : ''}  ${x.file}`);
  const n = (p) => findings.filter((x) => x.sev === p).length;
  console.log(`\n${files.length} files · P0 ${n('P0')} · P1 ${n('P1')} · P2 ${n('P2')} → ${n('P0') + n('P1') ? 'FAIL' : 'PASS'}`);
}
process.exit(findings.some((x) => x.sev !== 'P2') ? 1 : 0);
