#!/usr/bin/env node
// Motion & design forensics capture for one URL. Produces report.json, report.md, screenshots,
// contact sheet, intro filmstrip, video and extracted shaders.
// Usage: node capture.mjs <url> [--out DIR] [--settle 6000] [--max-steps 24] [--click "css"]...
//        [--channel chrome] [--headed] [--no-video] [--skip mobile,reduced,hover,axe,perf]
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { analyzeMotion, detectStagger, scrollSmoothing, frameStats, scanBundles, summarizeShaders, virtualScrollProxy } from './lib/analyze.mjs';
import { renderMarkdown } from './lib/report.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

// ---------- args ----------
const argv = process.argv.slice(2);
const opt = { out: null, settle: 6000, maxSteps: 24, click: [], channel: null, headed: false, video: true, skip: new Set(), width: 1440, height: 900 };
let url = null;
for (let i = 0; i < argv.length; i++) {
  const a = argv[i], next = () => argv[++i];
  if (a === '--out') opt.out = next();
  else if (a === '--settle') opt.settle = +next();
  else if (a === '--max-steps') opt.maxSteps = +next();
  else if (a === '--click') opt.click.push(next());
  else if (a === '--channel') opt.channel = next();
  else if (a === '--headed') opt.headed = true;
  else if (a === '--no-video') opt.video = false;
  else if (a === '--raw') opt.raw = true;
  else if (a === '--skip') next().split(',').forEach((s) => opt.skip.add(s.trim()));
  else if (a === '--viewport') [opt.width, opt.height] = next().split('x').map(Number);
  else if (!a.startsWith('--')) url = a;
}
if (!url) { console.error('usage: node capture.mjs <url> [--out DIR] [--settle ms] [--max-steps n] [--click css] [--channel chrome] [--headed] [--no-video] [--skip mobile,reduced,hover,axe,perf]'); process.exit(2); }
if (!/^(https?|file):\/\//.test(url)) url = 'https://' + url;
const host = new URL(url).host.replace(/[^\w.-]/g, '_');
const outDir = path.resolve(opt.out || path.join(process.cwd(), 'mf-out', `${host}-${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}`));
for (const d of ['shots', 'shaders', 'filmstrip', 'mobile']) fs.mkdirSync(path.join(outDir, d), { recursive: true });
const log = (...m) => console.error('[mf]', ...m);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const instrument = fs.readFileSync(path.join(here, 'lib', 'instrument.js'), 'utf8');

const report = { tool: 'web-motion-forensics/capture', version: 1, url, startedAt: new Date().toISOString(), options: { ...opt, skip: [...opt.skip] }, limitations: [], passErrors: {} };
let currentPass = 'setup';
const pass = async (name, fn) => { if (opt.skip.has(name)) { report.limitations.push(`pass "${name}" skipped by option`); return; } currentPass = name; const t0 = Date.now(); log('pass', name); try { await fn(); } catch (e) { report.passErrors[name] = String(e.message || e).split('\n')[0]; log('pass', name, 'FAILED', e.message); } log('pass', name, 'done', Date.now() - t0, 'ms'); };

// ---------- browser ----------
// smooth-scrolling disabled so any measured scroll inertia is JS-driven (Lenis etc.), not Chromium's
const launchArgs = ['--ignore-gpu-blocklist', '--enable-gpu-rasterization', '--disable-smooth-scrolling', '--autoplay-policy=no-user-gesture-required'];
let browser = null;
// Playwright's bundled browser first, then installed Chrome/Edge (avoids a forced browser download)
for (const channel of opt.channel ? [opt.channel] : [undefined, 'chrome', 'msedge']) {
  try { browser = await chromium.launch({ headless: !opt.headed, channel, args: launchArgs }); opt.channel = channel || 'playwright-chromium'; break; }
  catch (e) { log('launch failed for', channel || 'bundled chromium', '-', e.message.split('\n')[0]); }
}
if (!browser) { console.error('No Chromium available. Run `npx playwright install chromium` or install Google Chrome.'); process.exit(3); }
report.browser = { name: 'chromium', version: browser.version(), headless: !opt.headed, channel: opt.channel };
const util = await (await browser.newContext()).newPage(); // helper page for image diff / contact sheet

async function imgDiff(a, b) {
  return util.evaluate(async ([a, b]) => {
    const load = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
    const [ia, ib] = await Promise.all([load(a), load(b)]);
    const c = new OffscreenCanvas(96, 60), x = c.getContext('2d');
    x.drawImage(ia, 0, 0, 96, 60); const da = x.getImageData(0, 0, 96, 60).data;
    x.drawImage(ib, 0, 0, 96, 60); const db = x.getImageData(0, 0, 96, 60).data;
    let s = 0; for (let i = 0; i < da.length; i += 4) s += Math.abs(da[i] - db[i]) + Math.abs(da[i + 1] - db[i + 1]) + Math.abs(da[i + 2] - db[i + 2]);
    return s / (96 * 60 * 3 * 255);
  }, ['data:image/jpeg;base64,' + a.toString('base64'), 'data:image/jpeg;base64,' + b.toString('base64')]);
}

async function newPage(ctxOpts = {}) {
  const ctx = await browser.newContext({ viewport: { width: opt.width, height: opt.height }, deviceScaleFactor: 1, reducedMotion: 'no-preference', locale: 'en-US', ...ctxOpts });
  await ctx.addInitScript({ content: instrument });
  const page = await ctx.newPage();
  page.setDefaultTimeout(25000);
  return { ctx, page };
}

async function load(page, { filmstrip = false } = {}) {
  // Intro filmstrip via CDP screencast (~10 fps from navigation start); screenshots are too slow on WebGL pages
  let cdp = null, n = 0, last = -1000;
  const t0 = Date.now();
  if (filmstrip) {
    try {
      cdp = await page.context().newCDPSession(page);
      cdp.on('Page.screencastFrame', ({ data, sessionId }) => {
        const ms = Date.now() - t0;
        if (ms - last >= 95 && n < 150) { last = ms; n++; fs.writeFileSync(path.join(outDir, 'filmstrip', `t${String(ms).padStart(5, '0')}.jpg`), Buffer.from(data, 'base64')); }
        cdp.send('Page.screencastFrameAck', { sessionId }).catch(() => {});
      });
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 55, maxWidth: 960, maxHeight: 600 });
    } catch (e) { cdp = null; report.limitations.push('no intro filmstrip (CDP screencast unavailable): ' + e.message.split('\n')[0]); }
  }
  // Every pass starts at the top: go via about:blank so the target gets a fresh history entry. Re-navigating
  // the same URL is a replace navigation that keeps history.state, which routers (e.g. Astro ClientRouter)
  // use to restore the previous pass's scroll position.
  if (page.url() !== 'about:blank') await page.goto('about:blank').catch(() => {});
  try { await page.goto(url, { waitUntil: 'load', timeout: 60000 }); } catch (e) { report.limitations.push('load event timeout, continued after domcontentloaded: ' + e.message.split('\n')[0]); }
  await sleep(opt.settle); // same settle after load in every pass
  const y0 = await page.evaluate(() => scrollY).catch(() => 0);
  if (y0 > 0) report.limitations.push(`page restored scroll position ${Math.round(y0)}px after navigation; this pass started mid-page`);
  if (cdp) { await cdp.send('Page.stopScreencast').catch(() => {}); await cdp.detach().catch(() => {}); report.filmstripFrames = n; }
  for (const sel of opt.click) { try { await page.click(sel, { timeout: 4000 }); await sleep(1500); } catch { report.limitations.push(`--click "${sel}" not found/clickable`); } }
  await page.mouse.move(opt.width / 2, opt.height / 2);
}

const wheelBurst = async (page, total, parts = 4, gap = 50) => { for (let i = 0; i < parts; i++) { await page.mouse.wheel(0, total / parts); await sleep(gap); } };

// ---------- desktop session (video) ----------
const net = []; const consoleErrors = []; const pageErrors = []; const scriptBodies = []; let scriptBytes = 0;
// Screenshots on heavy WebGL pages stall while Playwright records video, so video gets its own pass (below).
const desktop = await newPage();
const { ctx: dctx, page } = desktop;
page.on('console', (m) => { if (m.type() === 'error' && consoleErrors.length < 50) consoleErrors.push(m.text().slice(0, 300)); });
page.on('pageerror', (e) => { if (pageErrors.length < 50) pageErrors.push(String(e.message).slice(0, 300)); });
page.on('requestfinished', async (req) => {
  try {
    const res = await req.response(); if (!res) return;
    const sizes = await req.sizes().catch(() => ({ responseBodySize: 0 }));
    const u = req.url(), type = req.resourceType();
    net.push({ pass: currentPass, url: u.split('?')[0].slice(0, 300), type, status: res.status(), bytes: sizes.responseBodySize, mime: (res.headers()['content-type'] || '').split(';')[0] });
    if ((type === 'script' || /\.(m?js|glsl|frag|vert|wgsl)$/.test(u.split('?')[0])) && scriptBytes < 25e6) {
      const body = (await res.body()).toString('utf8'); scriptBytes += body.length; scriptBodies.push({ url: u, body });
    }
  } catch {}
});

let stepsReached = 0, virtualScroll = false;
// Intro filmstrip in its own context: CDP screencast would collide with Playwright's video screencast
await pass('intro', async () => {
  const { ctx, page: p } = await newPage();
  await load(p, { filmstrip: true });
  await ctx.close();
});

await pass('load', async () => {
  await load(page);
  const inv = await page.evaluate(() => window.__mf.inventory());
  const vitals = await page.evaluate(() => ({ lcp: window.__mf.lcp, cls: +window.__mf.cls.toFixed(4), longtasks: window.__mf.longtasks.slice(0, 200) }));
  report.inventory = inv; report.vitals = { ...vitals, tbtApprox: vitals.longtasks.reduce((s, [, d]) => s + Math.max(0, d - 50), 0), longtaskCount: vitals.longtasks.length };
  virtualScroll = inv.page.scrollHeight <= inv.page.vh * 1.2;
  report.scrollModel = { documentScrollHeight: inv.page.scrollHeight, viewport: inv.page.vh, virtual: virtualScroll, label: 'MEASURED', note: virtualScroll ? 'document does not scroll natively: wheel input drives a transform/canvas-based virtual scroll' : 'native document scroll (possibly smoothed by JS)' };
});

await pass('sweep', async () => {
  // Storyboard: step through the page, screenshot each settled state, stop at the end.
  let prev = await page.screenshot({ type: 'jpeg', quality: 70 });
  fs.writeFileSync(path.join(outDir, 'shots', 'step-00.jpg'), prev);
  const steps = [{ step: 0, scrollY: await page.evaluate(() => scrollY), diff: null }];
  let still = 0;
  for (let s = 1; s <= opt.maxSteps; s++) {
    await wheelBurst(page, opt.height * 0.8);
    await sleep(1100);
    const shot = await page.screenshot({ type: 'jpeg', quality: 70 }).catch((e) => { report.limitations.push(`sweep step ${s}: screenshot failed (${e.message.split('\n')[0]})`); return null; });
    if (!shot) { stepsReached = s; continue; }
    fs.writeFileSync(path.join(outDir, 'shots', `step-${String(s).padStart(2, '0')}.jpg`), shot);
    const diff = +(await imgDiff(prev, shot)).toFixed(4);
    const st = await page.evaluate(() => ({ y: scrollY, h: document.documentElement.scrollHeight }));
    steps.push({ step: s, scrollY: Math.round(st.y), diff });
    prev = shot; stepsReached = s;
    if (!virtualScroll && st.y + opt.height >= st.h - 2) { if (++still >= 1) break; }
    if (virtualScroll) { if (diff < 0.004) { if (++still >= 2) break; } else still = 0; }
  }
  report.storyboard = steps;
});

await pass('perf', async () => {
  await load(page);
  await page.evaluate(() => window.__mf.startFrames());
  await sleep(1500); // idle segment
  const idle = await page.evaluate(() => { const r = window.__mf.stopFrames(); window.__mf.startFrames(); return r; });
  const dist = Math.max(1, stepsReached) * opt.height * 0.8;
  for (let y = 0; y < dist; y += 100) { await page.mouse.wheel(0, 100); await sleep(30); }
  await sleep(1200);
  const run = await page.evaluate(() => window.__mf.stopFrames());
  const draws = (r) => (r.d.length > 1 ? +((r.d[r.d.length - 1] - r.d[0]) / (r.d.length - 1)).toFixed(1) : 0);
  report.perf = { label: 'MEASURED', idle: { ...frameStats(idle.t), drawCallsPerFrame: draws(idle) }, scrolling: { ...frameStats(run.t), drawCallsPerFrame: draws(run) }, note: 'Headless frame cadence; compare GPU string in inventory.gpu. SwiftShader/software GL makes WebGL numbers pessimistic.' };
});

await pass('motion', async () => {
  await load(page);
  const targets = await page.evaluate(() => window.__mf.pickTargets(90));
  await page.evaluate(() => { window.__mf.wheel.length = 0; window.__mf.startSampling(); });
  await sleep(1500);
  const bursts = Math.min(Math.max(stepsReached, 3), 28);
  for (let b = 0; b < bursts; b++) { await wheelBurst(page, opt.height * 0.75, 5, 40); await sleep(1500); }
  const samples = await page.evaluate(() => window.__mf.stopSampling());
  const wheel = await page.evaluate(() => window.__mf.wheel);
  if (opt.raw) fs.writeFileSync(path.join(outDir, 'motion-samples.json'), JSON.stringify({ targets, wheel, samples }));
  // Virtual scroll: substitute a proxy element's displacement for scrollY so smoothing/pin/parallax still work
  let proxy = null;
  if (virtualScroll) {
    proxy = virtualScrollProxy(samples, targets);
    if (proxy) { samples.sy = proxy.sy; report.limitations.push(`virtual scroll: scroll position approximated by displacement of ${proxy.target}; ratios are relative to that element (MEASURED, proxy)`); }
    else report.limitations.push('virtual scroll without a DOM proxy (canvas-only content): smoothing/pin/parallax not computable; use storyboard + video');
  }
  const findings = analyzeMotion(samples, targets, opt.height, wheel, { virtual: virtualScroll });
  report.motion = { targets: targets.length, frames: samples.t.length, durationMs: Math.round(samples.t.at(-1) - samples.t[0]), scrollSource: proxy ? 'proxy: ' + proxy.target : virtualScroll ? 'none (virtual scroll)' : 'window.scrollY', smoothing: virtualScroll && !proxy ? null : scrollSmoothing(samples, wheel), findings, staggers: detectStagger(findings) };
  report.motionTargets = targets;
  // Post-scroll inventory: GSAP/ScrollTrigger/three state after everything was initialised
  const late = await page.evaluate(() => { const i = window.__mf.inventory(); return { libs: i.libs, gsapTweens: i.gsapTweens, scrollTriggers: i.scrollTriggers, three: i.three, animations: i.animations, contexts: i.contexts }; });
  report.inventoryAfterScroll = late;
});

async function energy(p) {
  // motion energy = number of opacity/transform/clip/filter changes over idle + one scroll burst
  await p.evaluate(() => { window.__mf.pickTargets(90); window.__mf.startSampling(); window.__mf.startFrames(); });
  await sleep(1500); await wheelBurst(p, opt.height); await sleep(1500);
  return p.evaluate(() => {
    const s = window.__mf.stopSampling(), f = window.__mf.stopFrames();
    let changes = 0;
    for (const arr of Object.values(s.el)) for (let i = 1; i < arr.length; i++) if (arr[i].slice(5).join('|') !== arr[i - 1].slice(5).join('|')) changes++;
    return { styleChanges: changes, drawCalls: f.d.length > 1 ? f.d[f.d.length - 1] - f.d[0] : 0, runningAnimations: document.getAnimations().filter((a) => a.playState === 'running').length, smoothScrollClass: /lenis-smooth|has-scroll-smooth/.test(document.documentElement.className) };
  });
}

await pass('hover', async () => {
  await load(page);
  report.energyNormal = await energy(page);
  // fresh navigation instead of scrollTo(0,0): JS smooth scrollers (Lenis etc.) override programmatic scrolling
  await load(page);
  // custom cursor probe
  await page.mouse.move(200, 200); await sleep(700);
  const a = await page.evaluate(() => window.__mf.fixedRects());
  const tx = opt.width - 320, ty = opt.height - 260;
  await page.mouse.move(tx, ty, { steps: 8 });
  const early = await page.evaluate(() => window.__mf.fixedRects());
  await sleep(800);
  const late = await page.evaluate(() => window.__mf.fixedRects());
  const followers = late.map((r, i) => ({ r, a: a.find((x) => x.id === r.id), e: early.find((x) => x.id === r.id) }))
    .filter(({ r, a }) => a && Math.hypot(r.cx - a.cx, r.cy - a.cy) > 150 && Math.hypot(r.cx - tx, r.cy - ty) < 80)
    .map(({ r, e }) => ({ desc: r.desc, size: `${Math.round(r.w)}x${Math.round(r.h)}`, blend: r.blend, pointerEvents: r.pe, lagPxRightAfterMove: e ? Math.round(Math.hypot(e.cx - tx, e.cy - ty)) : null }));
  report.cursor = { label: 'MEASURED', cssCursorNone: report.inventory?.page.cursorNone, followers, note: followers.length ? 'fixed element follows pointer; lag>0 right after move = eased/lerped follower' : 'no pointer-following fixed element detected' };
  // hover states of the first visible interactive elements
  const handles = await page.$$('a:visible, button:visible, [role=button]:visible');
  const hov = [];
  for (const h of handles.slice(0, 40)) {
    if (hov.length >= 8) break;
    const box = await h.boundingBox(); if (!box || box.y < 0 || box.y + box.height > opt.height || box.width < 8) continue;
    const snap = () => h.evaluate((el) => [el, ...el.querySelectorAll('*')].slice(0, 12).map((n) => { const c = getComputedStyle(n); return [c.transform, c.color, c.backgroundColor, c.opacity, c.clipPath, c.letterSpacing, c.textDecorationLine, c.borderRadius, c.scale, c.translate].join('|'); }));
    const before = await snap();
    await page.mouse.move(box.x + box.width * 0.75, box.y + box.height * 0.5, { steps: 4 }); await sleep(550);
    const after = await snap();
    const desc = await h.evaluate((el) => window.__mf.describe(el));
    const changed = []; const names = ['transform', 'color', 'background', 'opacity', 'clip-path', 'letter-spacing', 'text-decoration', 'radius', 'scale', 'translate'];
    before.forEach((b, i) => { const x = b.split('|'), y = (after[i] || '').split('|'); x.forEach((v, k) => { if (v !== y[k]) changed.push(`${i === 0 ? 'self' : 'child' + i}.${names[k]}: ${v.slice(0, 40)} → ${(y[k] || '').slice(0, 40)}`); }); });
    hov.push({ target: desc, changes: changed.slice(0, 8), magneticHint: changed.some((c) => /^self\.(transform|translate)/.test(c)) });
    await page.mouse.move(5, opt.height - 5); await sleep(300);
  }
  report.hover = { label: 'MEASURED', elements: hov };
});

await pass('axe', async () => {
  const src = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
  await page.evaluate(src);
  const r = await page.evaluate(async () => { const res = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa'], resultTypes: ['violations'] }); return res.violations.map((v) => ({ id: v.id, impact: v.impact, nodes: v.nodes.length, help: v.help })); });
  report.a11y = { label: 'MEASURED', tool: 'axe-core (wcag2a, wcag2aa)', violations: r };
});

report.consoleErrors = consoleErrors; report.pageErrors = pageErrors;
await dctx.close();

// ---------- network / bundles / shaders (from desktop session) ----------
const cls = (n) => { const u = n.url.toLowerCase(); if (/\.(glb|gltf|drc|obj|fbx|usdz|splinecode)$/.test(u)) return '3d-model'; if (/\.(ktx2|basis|hdr|exr)$/.test(u)) return 'gpu-texture/env'; if (/\.wasm$/.test(u)) return 'wasm'; if (/\.riv$/.test(u)) return 'rive'; if (/\.(mp4|webm|mov|m3u8)$/.test(u) || n.type === 'media') return 'video/media'; if (/\.(mp3|ogg|wav|m4a)$/.test(u)) return 'audio'; return n.type; };
// Each pass reloads the page, so totals are computed per unique URL (largest body) to avoid counting reloads.
const unique = new Map();
for (const n of net) { const prev = unique.get(n.url); if (!prev || Math.max(0, n.bytes || 0) > prev.bytes) unique.set(n.url, { ...n, bytes: Math.max(0, n.bytes || 0) }); }
const uniq = [...unique.values()], initial = net.filter((n) => n.pass === 'load');
const byClass = {};
for (const n of uniq) { const c = cls(n); (byClass[c] ||= { count: 0, bytes: 0 }); byClass[c].count++; byClass[c].bytes += n.bytes; }
const sum = (a) => a.reduce((s, n) => s + Math.max(0, n.bytes || 0), 0);
report.network = {
  note: 'totalBytes = unique URLs over the whole session (initial load + lazy loads while scrolling); initialBytes = first load until settle',
  requests: uniq.length, totalBytes: sum(uniq), initialRequests: initial.length, initialBytes: sum(initial), byClass,
  heavyAssets: uniq.filter((n) => ['3d-model', 'gpu-texture/env', 'wasm', 'rive', 'video/media'].includes(cls(n))).sort((a, b) => b.bytes - a.bytes).slice(0, 30).map((n) => ({ url: n.url.slice(-120), class: cls(n), bytes: n.bytes })),
  scripts: uniq.filter((n) => n.type === 'script').map((n) => ({ url: n.url.slice(-120), bytes: n.bytes })).slice(0, 60),
};
report.bundleSignatures = scanBundles(scriptBodies);
try {
  const shaders = await (async () => { const { ctx, page: p } = await newPage(); await load(p); const s = await p.evaluate(() => window.__mf.shaders); await ctx.close(); return s; })();
  report.shaders = summarizeShaders(shaders);
  for (const [k, s] of Object.entries(shaders)) fs.writeFileSync(path.join(outDir, 'shaders', `${k}.${s.type}.glsl`), s.src);
} catch (e) { report.passErrors.shaders = e.message; }

// ---------- mobile ----------
await pass('mobile', async () => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, reducedMotion: 'no-preference', userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1' });
  await ctx.addInitScript({ content: instrument });
  const p = await ctx.newPage();
  try { await p.goto(url, { waitUntil: 'load', timeout: 60000 }); } catch {}
  await sleep(opt.settle);
  await p.screenshot({ path: path.join(outDir, 'mobile', 'm-00.jpg'), type: 'jpeg', quality: 65 });
  for (let i = 1; i <= 4; i++) { await p.mouse.move(195, 420); await wheelBurst(p, 680); await sleep(1100); await p.screenshot({ path: path.join(outDir, 'mobile', `m-0${i}.jpg`), type: 'jpeg', quality: 65 }); }
  const m = await p.evaluate(() => { const i = window.__mf.inventory(); const wide = [...document.querySelectorAll('body *')].filter((e) => e.getBoundingClientRect().right > innerWidth + 1 && getComputedStyle(e).position !== 'fixed').slice(0, 5).map(window.__mf.describe); return { overflowX: document.documentElement.scrollWidth > innerWidth + 1, scrollWidth: document.documentElement.scrollWidth, wideElements: wide, canvases: i.canvases.length, contexts: i.contexts, libs: i.libs.map((l) => l.name), typographyTop: i.typography.slice(0, 5), smallTapTargetList: [...document.querySelectorAll('a,button')].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < document.documentElement.scrollHeight && (r.width < 24 || r.height < 24); }).map(window.__mf.describe) }; });
  report.mobile = { label: 'MEASURED', viewport: '390x844@2x touch', ...m, smallTapTargets: m.smallTapTargetList.length, smallTapTargetList: m.smallTapTargetList.slice(0, 8) };
  await ctx.close();
});

// ---------- reduced motion ----------
await pass('reduced', async () => {
  const { ctx, page: p } = await newPage({ reducedMotion: 'reduce' });
  try { await p.goto(url, { waitUntil: 'load', timeout: 60000 }); } catch {}
  await sleep(opt.settle);
  for (const sel of opt.click) await p.click(sel, { timeout: 3000 }).catch(() => {});
  await p.mouse.move(opt.width / 2, opt.height / 2);
  const e = await energy(p);
  await p.screenshot({ path: path.join(outDir, 'shots', 'reduced-motion.jpg'), type: 'jpeg', quality: 65 });
  const n = report.energyNormal || {};
  // Two channels: DOM style changes and WebGL draw calls. Run-to-run noise is ~±25 %, so only clear
  // reductions count; a canvas that keeps drawing at the same rate is not "reduced".
  const ratio = n.styleChanges ? +(e.styleChanges / n.styleChanges).toFixed(2) : null;
  const drawRatio = n.drawCalls ? +(e.drawCalls / n.drawCalls).toFixed(2) : null;
  const worst = Math.max(ratio ?? 0, drawRatio ?? 0);
  // A page that barely moves in normal mode (a few frames while scrolling, no style changes) has nothing to
  // reduce; a ratio of tiny numbers is noise, not evidence. ponytail: fixed thresholds, tune if false positives show up.
  const still = (n.styleChanges ?? 0) < 5 && (n.drawCalls ?? 0) < 40 && !n.runningAnimations && !(report.motion?.findings?.length);
  const verdict = still ? 'no autonomous motion (nothing to reduce)'
    : ratio === null && drawRatio === null ? 'unknown (no motion measured in normal mode)'
    : worst < 0.35 ? 'respects prefers-reduced-motion (motion strongly reduced)'
    : Math.min(ratio ?? 1, drawRatio ?? 1) < 0.5 ? 'partially reduced'
    : 'ignores prefers-reduced-motion';
  report.reducedMotion = { label: 'MEASURED', normal: n, reduce: e, styleChangeRatio: ratio, drawCallRatio: drawRatio, cssReducedMotionRules: report.inventory?.css.reducedMotionRules, verdict };
  await ctx.close();
});

// ---------- video: one continuous scroll-through, recorded in its own context ----------
if (opt.video) await pass('video', async () => {
  let v;
  try { v = await newPage({ recordVideo: { dir: outDir, size: { width: 1280, height: 800 } } }); }
  catch (e) { report.limitations.push('no video: Playwright ffmpeg missing (`npx playwright install ffmpeg` enables session.webm)'); return; }
  await load(v.page);
  const bursts = Math.min(Math.max(stepsReached, 3), 30);
  for (let b = 0; b < bursts; b++) { await wheelBurst(v.page, opt.height * 0.8, 5, 40); await sleep(900); }
  const vo = v.page.video();
  await v.ctx.close();
  fs.renameSync(await vo.path(), path.join(outDir, 'session.webm'));
  report.video = 'session.webm';
});

// ---------- contact sheet ----------
try {
  const shots = fs.readdirSync(path.join(outDir, 'shots')).filter((f) => f.startsWith('step-')).sort();
  const imgs = shots.map((f) => `<figure><img src="data:image/jpeg;base64,${fs.readFileSync(path.join(outDir, 'shots', f)).toString('base64')}"><figcaption>${f}</figcaption></figure>`).join('');
  await util.setViewportSize({ width: 1600, height: 900 });
  await util.setContent(`<style>body{margin:0;background:#111;color:#ddd;font:12px system-ui;display:grid;grid-template-columns:repeat(4,1fr);gap:6px;padding:6px}figure{margin:0}img{width:100%;display:block}</style>${imgs}`);
  await util.waitForTimeout(300);
  await util.screenshot({ path: path.join(outDir, 'contact-sheet.jpg'), type: 'jpeg', quality: 70, fullPage: true });
  report.contactSheet = 'contact-sheet.jpg';
} catch (e) { report.passErrors.contactSheet = e.message.split('\n')[0]; log('contact sheet failed', e.message); }

report.finishedAt = new Date().toISOString();
if (report.inventory?.gpu && /swiftshader|llvmpipe|software/i.test(report.inventory.gpu)) report.limitations.push(`software WebGL renderer (${report.inventory.gpu}): frame times are not representative of real GPUs`);
report.limitations.push('cross-origin stylesheets cannot be read (see inventory.css.blockedSheets)', 'shader capture misses programs compiled inside Web Workers / OffscreenCanvas in workers', 'easing fits are approximations against a fixed catalogue; custom curves show as high RMSE');
fs.writeFileSync(path.join(outDir, 'report.json'), JSON.stringify(report, null, 1));
fs.writeFileSync(path.join(outDir, 'report.md'), renderMarkdown(report));
// browser.close() can hang on some Chrome builds after video contexts; never let it block the result
await Promise.race([browser.close().catch(() => {}), sleep(10000)]);
console.log(outDir);
process.exit(0);
