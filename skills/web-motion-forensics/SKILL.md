---
name: web-motion-forensics
description: Use when a reference website with ambitious motion, WebGL/3D, scroll-driven storytelling, smooth scrolling, page transitions or award-level art direction has to be understood, reverse-engineered into design principles and a buildable technical spec, or rebuilt in original form; also when checking an animated site you built against such references for motion quality, performance, responsiveness and accessibility.
---

# Web Motion Forensics

Turn a reference site into **evidence → principles → spec → original build → verified quality**.
The output is a reusable understanding of *why* the site feels expensive and *how* to build that
quality again, never a copy of its assets, code, text or brand.

## Ground rules

1. **Label every claim.** `CONFIRMED` (read from runtime/source: globals, `getAnimations()`, GSAP/three
   introspection, CSS rules, shader source) · `MEASURED` (derived from sampled frames/pixels, with numbers)
   · `INFERRED` (signature/heuristic/visual judgement) · `UNKNOWN` (not observable; say what would resolve it).
   Spec lines without a label are not done.
2. **Reconstruct, don't copy.** Re-implement techniques with your own content, art direction and code.
   Captured shaders/bundles are study material: never paste them into deliverables.
3. **Only claim what ran.** "Tested" means `capture.mjs` + `gate.mjs` ran on the build and you read the output.
4. **Existing production sites stay untouched** until the owner explicitly approves applying the work there.
   Prototype in a separate directory.

## Setup (once per machine)

```bash
cd <skill-dir>/scripts && npm install          # playwright + axe-core
node selftest.mjs                               # optional: verifies measurement accuracy on a fixture
```

`capture.mjs` uses Playwright's Chromium if installed, else falls back to installed Chrome/Edge.
If none works: `npx playwright install chromium`.

## Workflow

### 1. Capture (evidence)

```bash
node <skill-dir>/scripts/capture.mjs https://reference.example --out runs/ref-a
#   --click "button.enter"   enter-gates / cookie banners (repeatable)
#   --settle 9000            long preloaders        --headed   real GPU timings
#   --max-steps 30           long pages             --skip mobile,reduced,hover,axe,perf
```

Produces `report.md` (read it fully), `report.json`, `contact-sheet.jpg`, `shots/step-XX.jpg`,
`filmstrip/` (intro, ~10 fps), `mobile/`, `shots/reduced-motion.jpg`, `shaders/*.glsl`, `session.webm`.
A run takes 2–5 minutes. Run captures one at a time: parallel runs distort the timing numbers.
**Look at the images** (contact sheet, filmstrip start/end, mobile, reduced motion). If your agent
cannot view images, state that and mark all visual judgements `UNKNOWN`.

Go deeper only where the report leaves a concrete gap; see `references/fingerprints.md`
(manual DevTools probes, REA bundle export, Spector.js frame capture, source maps).

### 2. Decode (four lenses)
Fill the decode sheet in `references/analysis-lenses.md`, one pass per lens:
Creative Director (concept, dramaturgy, pacing), Motion Designer (timing/easing tokens,
choreography, continuity), 3D/WebGL developer (scene, materials, shaders, post-FX, input mapping),
Senior Frontend Engineer (scroll model, architecture, loading, responsive, a11y, fallbacks).

### 3. Specify
Write `SPEC.md` from `references/spec-template.md`: principles, motion tokens, section storyboard,
technique → recipe mapping, stack decision, budgets, fallbacks, evidence column, open questions.
Adapt to the target project's constraints (CSP, build step, framework, hosting) before choosing a stack.

### 4. Build an original prototype
Pick implementations from `references/recipes.md`. Own content and art direction; keep the
measured *qualities* (timing feel, scroll physics, density of motion, dramaturgy), not the look.

### 5. Verify and iterate

```bash
node <skill-dir>/scripts/serve.mjs ./proto --port 5173 --csp "default-src 'self'"   # the target's real headers
node <skill-dir>/scripts/capture.mjs http://127.0.0.1:5173/ --out runs/proto
node <skill-dir>/scripts/gate.mjs runs/proto/report.json --compare runs/ref-a/report.json --budget-mb 3
```

Fix every FAIL, explain every WARN, re-run. A failing performance gate is found by bisecting features,
not by guessing (method in `references/quality-gates.md`). Compare the motion fingerprint with the
reference (half-life, durations, easing families); stagger and pin counts only compare when the same kind
of element was sampled. Then look at the build's contact sheet like a creative director: the gate cannot
see a broken act, a cramped header or text over busy imagery.

## Quick reference

| Question | Where the answer comes from |
|---|---|
| Which libraries/versions? | report §1: CONFIRMED globals vs INFERRED bundle signatures |
| Smooth scroll? Feel? | report §2: `halfLifeMs` → `lenisLerpOption` (= ln2 / (60·t½)); per-frame factors depend on Hz |
| Reveal timing/easing/stagger | report §3 transitions (MEASURED) + GSAP tweens / CSS tokens (CONFIRMED) |
| Pins, parallax, scrub | report §3 pins/parallax, ScrollTriggers; virtual scroll → storyboard + video |
| 3D scene, shaders, post-FX | report §4: three.js scene graph, `shaders/*.glsl` techniques |
| Type, colour, layout tokens | report §5 (computed styles) + your visual read of screenshots |
| Hover/cursor micro-interactions | report §6 |
| Performance, a11y, mobile, reduced motion | report §7, `gate.mjs` |

## Common mistakes

- Analysing with `prefers-reduced-motion: reduce` (some tools default to it): the motion disappears.
- Treating a bundle string match as proof. It is `INFERRED` until a runtime global or behaviour confirms it.
- Copying a reference's signature composition. Extract the principle ("one bold kinetic headline
  against a calm 3D field"), then design your own expression.
- Shipping motion without a reduced-motion path, a no-WebGL fallback, or offscreen pausing.
- Trusting headless frame times on software GL (`inventory.gpu` contains SwiftShader): re-run `--headed`.
- Virtual-scroll sites (document height = viewport): ratios are measured against a proxy element;
  canvas-only pages give none. Rely on storyboard, video and runtime introspection, and say so.
- Copying a per-frame lerp factor: it depends on the display rate. Use the half-life or `lenisLerpOption`.
- "Library present" ≠ "effect active": check the measured value (e.g. Lenis loaded but smoothing off).
