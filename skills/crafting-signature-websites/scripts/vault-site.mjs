#!/usr/bin/env node
// Writes the MEASURED skeleton of a vault site note from a web-motion-forensics report.json.
// The "Read / Principles / Theirs / Defaults" sections stay as prompts for the human/agent judgement.
// Usage: node vault-site.mjs <report.json> --category <handwerk|saas|coaching|…> --slug <slug> [--vault <dir>] [--force]
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const opt = (k, d) => (args.includes(k) ? args[args.indexOf(k) + 1] : d);
const file = args.find((a, i) => !a.startsWith('--') && !['--category', '--slug', '--vault'].includes(args[i - 1]));
const category = opt('--category'), slug = opt('--slug');
const vault = opt('--vault', path.join(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1')), '..', 'references', 'vault'));
if (!file || !category || !slug) { console.error('usage: node vault-site.mjs <report.json> --category <cat> --slug <slug> [--vault dir] [--force]'); process.exit(2); }

const r = JSON.parse(fs.readFileSync(file, 'utf8'));
const inv = r.inventory || {};
const hex = (c) => { const m = String(c).match(/\d+(\.\d+)?/g); return m && m.length >= 3 ? '#' + m.slice(0, 3).map((v) => Math.round(+v).toString(16).padStart(2, '0')).join('').toUpperCase() : c; };
const uniq = (a) => [...new Set(a)];
const css = inv.css || {};
const cssFeatures = Object.entries({ 'scroll-timeline': css.scrollTimeline, 'view-transition': css.viewTransition, 'container-queries': css.containerQueries, 'clip-path': css.clipPath, 'mix-blend': css.blend, 'backdrop-filter': css.backdrop, '@property': css.atProperty, 'will-change': css.willChange, 'reduced-motion rules': css.reducedMotionRules, 'focus-visible rules': css.focusVisibleRules }).filter(([, v]) => v).map(([k, v]) => `${k} ${v}`);
const finds = r.motion?.findings || [];
const kinds = Object.entries(finds.reduce((m, f) => ((m[f.kind] = (m[f.kind] || 0) + 1), m), {})).map(([k, v]) => `${k} ×${v}`);
const eases = uniq(finds.map((f) => f.easing?.confident && f.easing.best).filter(Boolean));
const durs = finds.map((f) => f.durationMs).filter(Boolean).sort((a, b) => a - b);
const a11y = (r.a11y?.violations || []).map((v) => `${v.id} (${v.impact}, ${v.nodes})`);
const typo = (inv.typography || []).slice(0, 6).map((t) => `\`${t.key}\` "${String(t.sample).slice(0, 40)}" <${t.tag}>`);
// Older captures called a page 'still' even when the motion pass found motion; don't repeat that claim.
const rm = /no autonomous/.test(r.reducedMotion?.verdict || '') && finds.length ? `unknown (probe saw no change, but ${finds.length} motions were measured)` : r.reducedMotion?.verdict || 'n/a';
const mb = ((r.network?.totalBytes || 0) / 1e6).toFixed(1);

const md = `---
type: site
category: ${category}
url: ${r.url}
captured: ${String(r.startedAt || '').slice(0, 10)}
evidence: research/runs/${slug}/report.json (lab, not shipped)
---

# ${inv.page?.title || slug}

## Measured
- **Outline** (MEASURED, ${inv.structure?.sections ?? '?'} sections; landmarks ${(inv.structure?.landmarks || []).join(', ') || 'none'}):
${(inv.structure?.headings || []).slice(0, 18).map((h) => `  - ${h.slice(0, 90)}`).join('\n') || '  - (no headings found)'}
- **Faces** (MEASURED): ${(inv.fonts || []).slice(0, 6).join(' · ') || 'n/a'}
- **Type scale, largest first** (MEASURED):
${typo.map((t) => `  - ${t}`).join('\n') || '  - n/a'}
- **Colours** (MEASURED): text ${uniq((inv.colors?.text || []).map(hex)).slice(0, 6).join(' ')} · background ${uniq((inv.colors?.background || []).map(hex)).slice(0, 6).join(' ')}
- **Libraries** (CONFIRMED/INFERRED): ${(inv.libs || []).map((l) => `${l.name}${l.version ? ' ' + l.version : ''} (${l.label})`).join(', ') || 'none detected'}${inv.frameworks?.length ? ` · frameworks: ${inv.frameworks.join(', ')}` : ''}${inv.canvases?.length ? ` · canvases: ${inv.canvases.length}` : ''}
- **CSS features** (MEASURED): ${cssFeatures.join(', ') || 'none of the tracked ones'}
- **Media** (MEASURED): ${inv.media ? `${inv.media.images} images (${inv.media.imagesSrcset} srcset, ${inv.media.imagesLazy} lazy), ${inv.media.videos?.length || 0} videos, ${inv.media.svgs} svgs` : 'n/a'}
- **Motion** (MEASURED): ${kinds.join(', ') || 'no scroll-linked motion found'}${durs.length ? ` · durations ${durs[0]}–${durs.at(-1)} ms` : ''}${eases.length ? ` · easings ${eases.join(', ')}` : ''}${r.motion?.smoothing?.verdict ? ` · scroll: ${r.motion.smoothing.verdict}` : ''}
- **Quality** (MEASURED, local run): LCP ${r.vitals?.lcp ?? '?'} ms · CLS ${r.vitals?.cls ?? '?'} · TBT≈${r.vitals?.tbtApprox ?? '?'} ms · ${mb} MB / ${r.network?.requests ?? '?'} requests · scroll p95 ${r.perf?.scrolling?.p95 ?? '?'} ms · reduced motion: ${rm} · axe: ${a11y.length ? a11y.slice(0, 4).join(', ') : 'no violations'}

## Read (INFERRED, from the contact sheet)
- Artifact:
- Concept sentence:
- Silhouette:
- Type voice:
- Palette logic:
- Motion grammar:
- Trust devices:
- Conversion path:

## Principles (transferable, as rules)
-

## Theirs (do not copy)
-

## Defaults / slop present
-
`;
const out = path.join(vault, 'sites', `${slug}.md`);
fs.mkdirSync(path.dirname(out), { recursive: true });
if (fs.existsSync(out) && !args.includes('--force')) { console.error(`exists: ${out} (use --force)`); process.exit(1); }
fs.writeFileSync(out, md);
console.log('wrote', out);
