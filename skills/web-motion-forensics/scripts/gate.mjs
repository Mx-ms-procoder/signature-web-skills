#!/usr/bin/env node
// Quality gate for a build, using a capture.mjs report. Exit 1 on any FAIL.
// Usage: node gate.mjs <report.json> [--compare <reference-report.json>] [--budget-mb 6]
import fs from 'node:fs';

const argv = process.argv.slice(2);
const file = argv.find((a) => !a.startsWith('--') && argv[argv.indexOf(a) - 1] !== '--compare' && argv[argv.indexOf(a) - 1] !== '--budget-mb');
const cmpPath = argv.includes('--compare') ? argv[argv.indexOf('--compare') + 1] : null;
const budgetMb = argv.includes('--budget-mb') ? +argv[argv.indexOf('--budget-mb') + 1] : 6;
if (!file) { console.error('usage: node gate.mjs <report.json> [--compare ref.json] [--budget-mb 6]'); process.exit(2); }
const r = JSON.parse(fs.readFileSync(file, 'utf8'));
const rows = [];
const gate = (level, name, ok, detail) => rows.push({ status: ok ? 'PASS' : level, name, detail });
const softGL = /swiftshader|llvmpipe|software/i.test(r.inventory?.gpu || '');

gate('FAIL', 'capture passes completed', !Object.keys(r.passErrors || {}).length, JSON.stringify(r.passErrors));
gate('FAIL', 'no console/page errors', !(r.consoleErrors?.length || r.pageErrors?.length), [...(r.consoleErrors || []), ...(r.pageErrors || [])].slice(0, 3).join(' | '));
const sc = r.perf?.scrolling || {};
gate(softGL ? 'WARN' : 'FAIL', 'scroll frame time p95 ≤ 33.4 ms', sc.p95 <= 33.4, `p95 ${sc.p95} ms, p50 ${sc.p50} ms${softGL ? ' (software GL: re-run --headed for real numbers)' : ''}`);
gate('WARN', 'scroll jank ≤ 5 % frames > 25 ms', sc.jankRatio <= 0.05, `${(sc.jankRatio * 100).toFixed(1)} % frames > 25 ms, >50 ms: ${sc.over50ms} (display ${sc.fpsMedian} Hz)`);
gate('FAIL', 'CLS ≤ 0.1', (r.vitals?.cls ?? 0) <= 0.1, `CLS ${r.vitals?.cls}`);
gate('WARN', 'LCP ≤ 2500 ms (local run)', (r.vitals?.lcp ?? 0) <= 2500, `LCP ${r.vitals?.lcp} ms`);
gate('WARN', 'total blocking time ≈ ≤ 300 ms', (r.vitals?.tbtApprox ?? 0) <= 300, `TBT≈${r.vitals?.tbtApprox} ms, long tasks ${r.vitals?.longtaskCount}`);
gate('WARN', `transfer ≤ ${budgetMb} MB (whole page incl. lazy loads)`, (r.network?.totalBytes || 0) <= budgetMb * 1e6, `${((r.network?.totalBytes || 0) / 1e6).toFixed(2)} MB in ${r.network?.requests} unique requests; initial load ${((r.network?.initialBytes || 0) / 1e6).toFixed(2)} MB`);
gate('FAIL', 'no horizontal overflow at 390 px', r.mobile && r.mobile.overflowX === false, r.mobile ? `scrollWidth ${r.mobile.scrollWidth} ${r.mobile.wideElements?.join(', ') || ''}` : 'mobile pass missing');
gate('WARN', 'tap targets ≥ 24 px', !(r.mobile?.smallTapTargets > 0), `${r.mobile?.smallTapTargets} small targets ${(r.mobile?.smallTapTargetList || []).join(', ')}`);
gate('FAIL', 'prefers-reduced-motion honoured', /respects|partially|no autonomous/.test(r.reducedMotion?.verdict || ''), r.reducedMotion?.verdict);
const serious = (r.a11y?.violations || []).filter((v) => ['critical', 'serious'].includes(v.impact));
gate('FAIL', 'axe: no critical/serious violations', r.a11y && !serious.length, r.a11y ? serious.map((v) => `${v.id}(${v.nodes})`).join(', ') : 'axe pass missing');
gate('WARN', 'axe: no moderate/minor violations', !(r.a11y?.violations || []).some((v) => !['critical', 'serious'].includes(v.impact)), (r.a11y?.violations || []).filter((v) => !['critical', 'serious'].includes(v.impact)).map((v) => v.id).join(', '));
gate('FAIL', 'html lang set', !!r.inventory?.page?.lang, `lang=${r.inventory?.page?.lang}`);
gate('FAIL', 'all images have alt', !(r.inventory?.media?.imagesNoAlt > 0), `${r.inventory?.media?.imagesNoAlt} without alt`);
gate('WARN', ':focus-visible styles present', (r.inventory?.css?.focusVisibleRules || 0) > 0, `${r.inventory?.css?.focusVisibleRules} rules`);
const contexts = r.inventoryAfterScroll?.contexts || r.inventory?.contexts || [];
if (contexts.some((c) => /webgl/.test(c.type))) {
  const idleDraws = r.perf?.idle?.drawCallsPerFrame ?? 0;
  gate('WARN', 'WebGL idle cost bounded (≤ 50 draw calls/frame)', idleDraws <= 50, `${idleDraws} draw calls/frame while idle`);
}

const w = Math.max(...rows.map((x) => x.name.length));
for (const x of rows) console.log(`${x.status.padEnd(4)}  ${x.name.padEnd(w)}  ${x.detail || ''}`);

if (cmpPath) {
  const ref = JSON.parse(fs.readFileSync(cmpPath, 'utf8'));
  const tok = (rep) => {
    const tr = (rep.motion?.findings || []).filter((f) => f.kind === 'transition' && f.driver.startsWith('time'));
    const durs = tr.map((f) => f.durationMs).sort((a, b) => a - b);
    const fam = {}; tr.forEach((f) => { if (f.easing?.rmse < 0.06) { const k = f.easing.best.split(' ')[0]; fam[k] = (fam[k] || 0) + 1; } });
    return {
      'scroll half-life ms': rep.motion?.smoothing?.halfLifeMs ?? '-', 'Lenis lerp equivalent': rep.motion?.smoothing?.lenisLerpOption ?? '-',
      'time-based transitions': tr.length, 'median duration ms': durs.length ? durs[Math.floor(durs.length / 2)] : '-',
      'easing families': Object.entries(fam).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k}×${v}`).join(' ') || '-',
      'stagger interval ms': (rep.motion?.staggers || []).map((s) => s.intervalMs).join(',') || '-',
      'pins': (rep.motion?.findings || []).filter((f) => f.kind === 'pin').length, 'parallax layers': (rep.motion?.findings || []).filter((f) => f.kind === 'parallax').length,
      'webgl': contextsOf(rep), 'scroll p95 ms': rep.perf?.scrolling?.p95 ?? '-', 'transfer MB (total/initial)': `${((rep.network?.totalBytes || 0) / 1e6).toFixed(1)} / ${((rep.network?.initialBytes || 0) / 1e6).toFixed(1)}`,
    };
  };
  const contextsOf = (rep) => [...new Set((rep.inventoryAfterScroll?.contexts || rep.inventory?.contexts || []).map((c) => c.type))].join(',') || 'none';
  const a = tok(ref), b = tok(r);
  console.log('\nMotion fingerprint comparison (reference → build)');
  for (const k of Object.keys(a)) console.log(`  ${k.padEnd(26)} ${String(a[k]).padEnd(22)} → ${b[k]}`);
}
const fails = rows.filter((x) => x.status === 'FAIL').length, warns = rows.filter((x) => x.status === 'WARN').length;
console.log(`\n${fails ? 'GATE FAILED' : 'GATE PASSED'}: ${rows.length - fails - warns} pass, ${warns} warn, ${fails} fail`);
process.exit(fails ? 1 : 0);
