# Quality gates

`gate.mjs` automates what can be measured; the manual list covers what cannot.

## Automated (gate.mjs on a capture report)

| Check | Level | Threshold | Why |
|---|---|---|---|
| capture passes completed | FAIL | no pass errors | otherwise the report is partial |
| console / page errors | FAIL | 0 | broken motion often fails silently |
| scroll frame time p95 | FAIL (WARN on software GL) | ≤ 33.4 ms | 30 fps floor while scrolling |
| jank ratio | WARN | ≤ 10 % frames > 1.5 × median | perceived stutter |
| CLS | FAIL | ≤ 0.1 | reveals must not shift layout (animate transform/opacity only) |
| LCP (local) | WARN | ≤ 2.5 s | preloaders must not hide content for long |
| TBT approx | WARN | ≤ 300 ms | heavy init (shader compile, splitting) blocks input |
| transfer | WARN | ≤ `--budget-mb` (default 6) | 3D sites: justify every MB |
| horizontal overflow at 390 px | FAIL | none | classic split-text / marquee bug |
| tap targets | WARN | ≥ 24 px | WCAG 2.2 target size (minimum) |
| prefers-reduced-motion | FAIL | style-change ratio < 0.8 | WCAG 2.3.3 intent; vestibular safety |
| axe critical/serious | FAIL | 0 | contrast, names, roles |
| html lang, img alt | FAIL | present | basics |
| :focus-visible styles | WARN | > 0 rules | custom cursors often kill focus visibility |
| WebGL idle draw calls | WARN | ≤ 50 / frame | idle scenes should be cheap or paused |

`--compare ref.json` prints the motion fingerprint (lerp, settle, median duration, easing families,
stagger, pins, parallax, WebGL, p95, MB) next to the reference: use it to check you hit the *feel*.

## When a performance gate fails: bisect, don't guess

Disable one feature per variant and measure scroll frame times (≥ 2 runs each; headless variance is
large). Replace JS via request interception and inject CSS in a context with `bypassCSP: true`: under a
strict CSP `addStyleTag` is blocked, and a swallowed error silently turns every variant into the baseline.

```js
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, bypassCSP: true });
const page = await ctx.newPage();
await page.route('**/main.js', (r) => r.fulfill({ contentType: 'text/javascript', body: src.replace(FEATURE, '[]') }));
await page.addInitScript({ path: '<skill>/scripts/lib/instrument.js' });   // provides __mf.startFrames/stopFrames
await page.goto(url); await page.addStyleTag({ content: '.suspect { will-change: transform }' });
await page.evaluate(() => __mf.startFrames());
for (let y = 0; y < 5000; y += 100) { await page.mouse.wheel(0, 100); await page.waitForTimeout(30); }
const t = (await page.evaluate(() => __mf.stopFrames())).t;                 // rAF timestamps → p95, % > 25 ms
```

Typical culprits found this way: scrubbed transforms on layers with large blurs/shadows (fix:
`will-change: transform`), scrubbed `filter`, shader compilation / PMREM on the main thread (fix: matcaps,
`compileAsync`, idle-time init).

## Manual (cannot be automated reliably)

- Keyboard: Tab through everything; focus visible over canvas/cursor layers; no focus inside hidden menus.
- Screen reader smoke test: split text keeps a readable label (`aria-label` on the parent, children `aria-hidden`).
- Real device: one mid-range Android + one iPhone; scroll feel with touch (Lenis does not smooth touch by default).
- Real GPU timing: `capture.mjs --headed` or DevTools Performance panel on a laptop on battery.
- Visual QA at 390, 768, 1280, 1440, 1920 widths; long words in headlines; no text over busy 3D without contrast.
- Motion review: watch `session.webm` at 0.5× speed: no pops, no double-triggered reveals, no flicker on resize.

## Design-quality bar (reviewer checklist)

- One clear focal point per viewport; motion supports hierarchy, never competes with reading.
- Consistent token use: no ad-hoc durations/easings outside the token table.
- Entrances are interruptible and never block scrolling; scroll-jacking only for deliberate, short scenes.
- Every 3D element has a purpose in the story (not decoration that costs 3 MB).
- Content is readable with JS disabled or before JS loads (progressive enhancement); hidden-until-animated
  content is revealed on reduced motion and on failure.

## Legal / ethics

- No copying of assets (models, textures, images, video, fonts without licence), copy text, logos,
  or distinctive layouts that identify the reference brand.
- Captured shaders and bundles: study only. Re-derive techniques from public knowledge.
- Respect robots/terms for automated capture; capture public pages only, no logins, no load testing.
