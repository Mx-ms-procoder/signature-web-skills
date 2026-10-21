// report.json -> report.md (evidence-labelled, skimmable). The agent writes the design/spec layer on top.
const kb = (b) => (b > 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.round((b || 0) / 1e3) + ' kB');
const tbl = (rows, head) => (rows.length ? [`| ${head.join(' | ')} |`, `|${head.map(() => '---').join('|')}|`, ...rows.map((r) => `| ${r.map((c) => String(c ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ')).join(' | ')} |`)].join('\n') : '_none_');

export function renderMarkdown(r) {
  const L = [], inv = r.inventory || {}, late = r.inventoryAfterScroll || {};
  const libs = [...(late.libs || inv.libs || [])];
  L.push(`# Motion forensics: ${r.url}`, '', `Captured ${r.startedAt} · ${r.browser?.channel} ${r.browser?.version} · headless=${r.browser?.headless} · GPU: \`${inv.gpu || 'unknown'}\``, '');
  L.push('Evidence labels: **CONFIRMED** = read from runtime API/source (globals, getAnimations, GSAP/three introspection, CSS rules, shader source) · **MEASURED** = derived from sampled frames/pixels · **INFERRED** = signature/heuristic · **UNKNOWN** = not observable here.', '');
  if (Object.keys(r.passErrors || {}).length) L.push('> Pass errors: ' + Object.entries(r.passErrors).map(([k, v]) => `${k}: ${v}`).join('; '), '');

  L.push('## 1. Stack', '', tbl(libs.map((l) => [l.name, l.version, l.label, l.evidence]), ['Library', 'Version', 'Label', 'Evidence']), '');
  L.push(`Frameworks (CONFIRMED by DOM/global markers): ${(inv.frameworks || []).join(', ') || 'none detected'}`, '');
  const confirmedNames = libs.map((l) => l.name.toLowerCase());
  const inferred = (r.bundleSignatures || []).filter((s) => !confirmedNames.some((n) => s.name.toLowerCase().includes(n.split(' ')[0].toLowerCase())));
  L.push('Bundle signatures (INFERRED, string match in shipped JS; verify before relying):', '', tbl(inferred.map((s) => [s.name, s.evidence]), ['Signature', 'Where']), '');

  L.push('## 2. Scroll model', '');
  L.push(`- ${r.scrollModel?.label}: ${r.scrollModel?.note} (document height ${r.scrollModel?.documentScrollHeight}px, viewport ${r.scrollModel?.viewport}px)`);
  if (r.motion?.scrollSource) L.push(`- Scroll source for motion analysis: ${r.motion.scrollSource}`);
  const sm = r.motion?.smoothing; if (sm) L.push(`- MEASURED smoothing: ${sm.verdict}; remaining distance at input end ≈ ${sm.remainingAtInputEnd ?? '?'} of burst; bursts analysed: ${sm.bursts}`);
  L.push(`- Storyboard: ${r.storyboard?.length || 0} settled states (shots/step-XX.jpg, contact-sheet.jpg). Intro filmstrip: ${r.filmstripFrames || 0} frames (filmstrip/).`, '');

  const F = r.motion?.findings || [];
  L.push('## 3. Motion findings', '', `Sampled ${r.motion?.targets} elements over ${r.motion?.frames} frames (${r.motion?.durationMs} ms).`, '');
  // identical rows (duplicated DOM, e.g. hover-text copies) are merged with a count
  const merge = (rows) => { const m = new Map(); rows.forEach((r) => { const k = r.join('§'); m.set(k, [r, (m.get(k)?.[1] || 0) + 1]); }); return [...m.values()].map(([r, n]) => [...r, n]); };
  const pins = F.filter((f) => f.kind === 'pin'), par = F.filter((f) => f.kind === 'parallax');
  if (pins.length) L.push('### Pinned sections', '', tbl(merge(pins.map((p) => [p.target, p.mechanism, p.label, p.pinnedViewports + ' vh'])), ['Element', 'Mechanism', 'Label', 'Pinned for', '×']), '');
  if (par.length) L.push('### Parallax', '', tbl(merge(par.map((p) => [p.target, p.speedFactor, p.note])).slice(0, 20), ['Element', 'Speed × scroll', 'Note', '×']), '');
  const tr = F.filter((f) => f.kind === 'transition');
  const groups = {};
  for (const f of tr) { const k = [f.channel, f.driver, Math.round(f.durationMs / 50) * 50, f.easing?.best || '-'].join('§'); (groups[k] ||= []).push(f); }
  const gRows = Object.entries(groups).sort((a, b) => b[1].length - a[1].length).slice(0, 30).map(([k, g]) => { const [ch, drv, dur, ease] = k.split('§'); const f = g[0]; return [ch, drv, dur + ' ms', ease + (f.easing ? ` (rmse ${f.easing.rmse}${f.easing.confident ? '' : ', low confidence'})` : ''), `${f.from} → ${f.to}`, g.length, g.slice(0, 2).map((x) => x.target).join(' ; ')]; });
  L.push('### Transitions (MEASURED, grouped)', '', tbl(gRows, ['Channel', 'Driver', '≈Duration', 'Best easing fit', 'Example values', 'Count', 'Examples']), '');
  if (r.motion?.staggers?.length) L.push('### Staggers', '', tbl(r.motion.staggers.map((s) => [s.channel, s.pattern, s.elements, s.intervalMs + ' ms', s.durationMs + ' ms', s.totalMs + ' ms', s.examples.join(' ; ')]), ['Channel', 'Pattern', 'Elements', 'Interval', 'Each', 'Cascade total', 'Examples']), '');
  const chan = F.filter((f) => f.kind === 'channel-animated');
  if (chan.length) L.push('### Animated clip-path / filter', '', tbl(chan.slice(0, 15).map((c) => [c.target, c.channel, c.distinctValues, c.example]), ['Element', 'Channel', 'Distinct values', 'Last value']), '');

  const tw = Array.isArray(late.gsapTweens) ? late.gsapTweens : [];
  if (tw.length) {
    const eases = {}; tw.forEach((t) => { if (t.ease) eases[t.ease] = (eases[t.ease] || 0) + 1; });
    const durs = {}; tw.forEach((t) => { durs[t.duration] = (durs[t.duration] || 0) + 1; });
    L.push('### GSAP tweens (CONFIRMED via gsap.globalTimeline)', '', `${tw.length} tweens/timelines. Eases: ${Object.entries(eases).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}×${v}`).join(', ') || 'default (power1.out)'}. Durations: ${Object.entries(durs).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => `${k}s×${v}`).join(', ')}`, '');
    L.push(tbl(tw.slice(0, 25).map((t) => [t.kind, t.duration, t.delay, t.ease, t.stagger, t.props.join(','), t.targetCount, t.targets.join(' ; '), t.scrollTrigger ? 'yes' : '']), ['Kind', 'Dur', 'Delay', 'Ease', 'Stagger', 'Props', '#Targets', 'Targets', 'ST']), '');
  }
  const st = Array.isArray(late.scrollTriggers) ? late.scrollTriggers : [];
  if (st.length) L.push('### ScrollTriggers (CONFIRMED)', '', tbl(st.slice(0, 30).map((s) => [s.trigger, s.startVar, s.endVar, s.pin ? 'pin' : '', s.scrub ?? '', s.toggleActions || '', s.start + '→' + s.end]), ['Trigger', 'start', 'end', 'Pin', 'Scrub', 'toggleActions', 'px']), '');
  const anims = late.animations || inv.animations || [];
  if (anims.length) L.push('### Web Animations / CSS animations running (CONFIRMED via document.getAnimations)', '', tbl(anims.slice(0, 20).map((a) => [a.type, a.name, a.duration, a.delay, a.easing, a.iterations, a.timeline, a.target]), ['Type', 'Name', 'Dur', 'Delay', 'Easing', 'Iter', 'Timeline', 'Target']), '');
  const css = inv.css || {};
  L.push('### CSS motion tokens (CONFIRMED from same-origin stylesheets)', '', `- Easings: ${Object.entries(css.easings || {}).map(([k, v]) => `\`${k}\`×${v}`).join(', ') || 'none'}`, `- Durations: ${Object.entries(css.durations || {}).map(([k, v]) => `${k}×${v}`).join(', ') || 'none'}`, `- Transitioned properties: ${Object.entries(css.transitionProps || {}).map(([k, v]) => `${k}×${v}`).join(', ') || 'none'}`, `- @keyframes: ${(css.keyframes || []).map((k) => k.name).join(', ') || 'none'} · scroll-driven CSS rules: ${css.scrollTimeline} · view-transition rules: ${css.viewTransition} · will-change: ${css.willChange} · blend modes: ${css.blend} · backdrop-filter: ${css.backdrop} · clip-path: ${css.clipPath}`, `- Stylesheets read: ${css.sheets - css.blockedSheets}/${css.sheets} (cross-origin blocked: ${css.blockedSheets})`, '');

  L.push('## 4. WebGL / canvas', '');
  L.push(`- Contexts created (CONFIRMED via getContext hook): ${(late.contexts || inv.contexts || []).map((c) => c.type + (c.offscreen ? '(offscreen)' : '') + (c.attrs ? ' ' + JSON.stringify(c.attrs) : '')).join('; ') || 'none'}`);
  L.push(`- Canvases: ${(inv.canvases || []).map((c) => `${c.w}x${c.h} css ${c.cssW}x${c.cssH} ${c.position} z=${c.z} pe=${c.pointerEvents}`).join('; ') || 'none'}`);
  const th = late.three || inv.three;
  if (th && typeof th === 'object') {
    if (th.renderer) L.push(`- three.js renderer (CONFIRMED): pixelRatio ${th.renderer.pixelRatio}, toneMapping ${th.renderer.toneMapping}, exposure ${th.renderer.exposure}, colorSpace ${th.renderer.colorSpace}, shadows ${th.renderer.shadows}, draw calls/frame ${th.renderer.calls}, triangles ${th.renderer.triangles}, programs ${th.renderer.programs}, textures ${th.renderer.textures}`);
    (th.scenes || []).forEach((s, i) => L.push(`- Scene ${i}: ${s.objects} objects; types ${JSON.stringify(s.types)}; materials ${JSON.stringify(s.materials)}; geometries ${JSON.stringify(s.geometries)}; vertices ${s.vertices}; instances ${s.instances}; lights ${s.lights.join(',') || 'none'}; cameras ${JSON.stringify(s.cameras)}; fog ${s.fog}; background ${s.background}; env ${s.environment}; custom uniforms: ${s.customUniforms.join(', ')}`));
  } else if (libs.some((l) => l.name === 'three.js')) L.push('- three.js present but devtools hook did not fire (bundled build without __THREE_DEVTOOLS__ or page defined it): scene graph UNKNOWN');
  const sh = r.shaders || [];
  if (sh.length) { L.push('', `Shaders captured (CONFIRMED source, files in shaders/): ${sh.length} (${sh.filter((s) => !s.builtin).length} non-builtin)`, '', tbl(sh.filter((s) => !s.builtin).slice(0, 20).map((s) => [s.id, s.type, s.name, s.lines, s.techniques.join(', '), s.uniforms.slice(0, 10).join(', ')]), ['File id', 'Type', 'Name', 'Lines', 'Techniques (INFERRED)', 'Uniforms'])); }
  L.push('');

  L.push('## 5. Visual design tokens (CONFIRMED computed styles)', '');
  L.push(`- Fonts loaded: ${(inv.fonts || []).join('; ') || 'none'}`);
  L.push(`- Text colours (by text volume): ${(inv.colors?.text || []).join(', ')}`, `- Background colours (by area): ${(inv.colors?.background || []).join(', ')}`, '');
  L.push(tbl((inv.typography || []).slice(0, 12).map((t) => [t.tag, t.key, t.chars, t.sample]), ['Tag', 'Family · size · weight · line-height · tracking · transform', 'Chars', 'Sample']), '');
  L.push(`Breakpoints (CONFIRMED media queries): ${Object.keys(css.breakpoints || {}).join(', ') || 'none readable'} · container queries: ${css.containerQueries}`, '');
  L.push(`Headings: ${(inv.structure?.headings || []).slice(0, 14).join(' · ')}`, '');

  L.push('## 6. Interaction', '');
  L.push(`- Custom cursor: css cursor:none=${r.cursor?.cssCursorNone}; followers: ${(r.cursor?.followers || []).map((f) => `${f.desc} ${f.size} blend=${f.blend} lag=${f.lagPxRightAfterMove}px`).join('; ') || 'none'} (${r.cursor?.label || 'not run'})`);
  (r.hover?.elements || []).forEach((h) => L.push(`- Hover ${h.target}: ${h.changes.length ? h.changes.join(' · ') : 'no computed-style change'}${h.magneticHint ? ' **(transform on hover → possible magnetic/translate effect)**' : ''}`));
  L.push('');

  L.push('## 7. Quality', '');
  const p = r.perf || {};
  L.push(`- Performance (MEASURED, headless): idle p50 ${p.idle?.p50}ms p95 ${p.idle?.p95}ms draws/frame ${p.idle?.drawCallsPerFrame}; scrolling p50 ${p.scrolling?.p50}ms p95 ${p.scrolling?.p95}ms (display ${p.scrolling?.fpsMedian} Hz) frames>25ms ${p.scrolling?.jankRatio} >50ms frames ${p.scrolling?.over50ms} draws/frame ${p.scrolling?.drawCallsPerFrame}`);
  L.push(`- Vitals: LCP ${r.vitals?.lcp}ms · CLS ${r.vitals?.cls} · long tasks ${r.vitals?.longtaskCount} (TBT≈${r.vitals?.tbtApprox}ms)`);
  const n = r.network || {};
  L.push(`- Network (unique URLs, whole session): ${n.requests} requests, ${kb(n.totalBytes)}; initial load ${n.initialRequests} requests / ${kb(n.initialBytes)}; ${Object.entries(n.byClass || {}).map(([k, v]) => `${k} ${v.count}/${kb(v.bytes)}`).join(', ')}`);
  if ((n.heavyAssets || []).length) L.push(`- Heavy assets: ${n.heavyAssets.slice(0, 10).map((a) => `${a.class} ${kb(a.bytes)} …${a.url.slice(-50)}`).join('; ')}`);
  const m = r.mobile || {};
  L.push(`- Mobile 390px: overflowX=${m.overflowX} (scrollWidth ${m.scrollWidth}) ${m.wideElements?.length ? 'wide: ' + m.wideElements.join(', ') : ''}; canvases ${m.canvases}; libs ${m.libs?.join(', ')}; tap targets <24px: ${m.smallTapTargets}`);
  const rm = r.reducedMotion || {};
  L.push(`- Reduced motion: ${rm.verdict} (style changes normal ${rm.normal?.styleChanges} → reduce ${rm.reduce?.styleChanges}; draw calls ${rm.normal?.drawCalls} → ${rm.reduce?.drawCalls}; CSS reduced-motion rules ${rm.cssReducedMotionRules})`);
  L.push(`- Accessibility (axe wcag2a/aa): ${(r.a11y?.violations || []).map((v) => `${v.id}(${v.impact}, ${v.nodes})`).join(', ') || (r.a11y ? 'no violations' : 'not run')}; lang=${inv.page?.lang}; landmarks ${inv.structure?.landmarks?.join(',')}; images without alt ${inv.media?.imagesNoAlt}/${inv.media?.images}; :focus-visible rules ${css.focusVisibleRules}`);
  L.push(`- Console errors: ${r.consoleErrors?.length || 0} · page errors: ${r.pageErrors?.length || 0}`, '');

  L.push('## 8. Limitations & unknowns', '', ...(r.limitations || []).map((x) => `- ${x}`), '');
  L.push('## Files', '', '- report.json (full data), contact-sheet.jpg, shots/step-XX.jpg, filmstrip/, mobile/, shaders/, session.webm (video of all desktop passes)', '');
  return L.join('\n');
}
