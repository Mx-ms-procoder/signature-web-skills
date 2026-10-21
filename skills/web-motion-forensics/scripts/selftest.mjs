#!/usr/bin/env node
// End-to-end accuracy check: serve a fixture with known motion parameters, run capture.mjs, assert the measurements.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { fitEasing, EASINGS } from './lib/analyze.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));

// 1) unit: easing fit recovers a known curve
const pts = Array.from({ length: 40 }, (_, i) => [i / 39, EASINGS['expo.out'].f(i / 39)]);
assert.equal(fitEasing(pts).best.name, 'expo.out');

// 2) end-to-end on the fixture
const html = fs.readFileSync(path.join(here, 'test', 'fixture.html'));
const server = http.createServer((_, res) => { res.writeHead(200, { 'content-type': 'text/html' }); res.end(html); }).listen(0);
const port = server.address().port;
const out = fs.mkdtempSync(path.join(fs.realpathSync(process.env.TEMP || process.env.TMPDIR || '/tmp'), 'mf-selftest-'));
// async spawn: a sync exec would block this process's event loop and the fixture server with it
const code = await new Promise((res) => spawn(process.execPath, [path.join(here, 'capture.mjs'), `http://127.0.0.1:${port}/`, '--out', out, '--settle', '1500', '--max-steps', '8', '--no-video', ...process.argv.slice(2)], { stdio: 'inherit' }).on('exit', res));
server.close();
assert.equal(code, 0, 'capture.mjs failed');
const r = JSON.parse(fs.readFileSync(path.join(out, 'report.json'), 'utf8'));
const F = r.motion.findings, results = [];
const check = (name, ok, got) => { results.push({ name, ok, got }); };

check('smooth-scroll lerp ≈ 0.1', Math.abs(r.motion.smoothing.lerpPerFrame - 0.1) <= 0.015, r.motion.smoothing);
const par = F.find((f) => f.kind === 'parallax' && /parallax/.test(f.target));
check('parallax speed ≈ 0.5', par && Math.abs(par.speedFactor - 0.5) <= 0.06, par);
const pin = F.find((f) => f.kind === 'pin' && /pin/.test(f.target));
check('sticky pin detected (CSS, ≈1vh)', pin && /sticky/.test(pin.mechanism) && pin.label === 'CONFIRMED' && Math.abs(pin.pinnedViewports - 1) < 0.25, pin);
const rev = F.filter((f) => f.kind === 'transition' && f.channel === 'opacity' && f.driver.startsWith('time'));
const durOk = rev.length >= 4 && rev.every((f) => Math.abs(f.durationMs - 1000) <= 120);
check('reveal duration ≈ 1000ms (opacity, time-based, ≥4 words)', durOk, rev.map((f) => f.durationMs));
const ty = F.filter((f) => f.kind === 'transition' && f.channel === 'translateY' && f.driver.startsWith('time') && f.easing);
check('reveal easing fits expo.out family', ty.length >= 3 && ty.filter((f) => /expo\.out|power4\.out|power3\.out/.test(f.easing.best)).length >= ty.length * 0.6, ty.map((f) => f.easing.best + ':' + f.easing.rmse));
const stg = r.motion.staggers.find((s) => Math.abs(s.intervalMs - 80) <= 20);
check('stagger ≈ 80ms', !!stg, r.motion.staggers);
check('CSS easing token read', Object.keys(r.inventory.css.easings).some((e) => e.includes('0.33, 1, 0.68, 1')), r.inventory.css.easings);
check('hover scale detected', r.hover.elements.some((h) => h.changes.some((c) => /transform/.test(c))), r.hover.elements.map((h) => h.changes));
check('no false pin for content of a fixed header', !F.some((f) => f.kind === 'pin' && /Navlink/.test(f.target)), F.filter((f) => f.kind === 'pin'));
check('0×0 fixed cursor follower detected', r.cursor.followers.length >= 1, r.cursor);
check('reduced motion respected', /respects|partially/.test(r.reducedMotion.verdict), r.reducedMotion);
check('no horizontal overflow on mobile', r.mobile.overflowX === false, r.mobile.scrollWidth);

for (const x of results) console.log(x.ok ? 'PASS' : 'FAIL', x.name, x.ok ? '' : String(JSON.stringify(x.got)).slice(0, 500));
console.log(`${results.filter((x) => x.ok).length}/${results.length} passed · report: ${out}`);
process.exit(results.every((x) => x.ok) ? 0 : 1);
