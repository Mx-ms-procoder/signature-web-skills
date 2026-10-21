# Fingerprints and deep probes

How techniques reveal themselves, and how to raise an `INFERRED` signal to `CONFIRMED`.

## Library / technique fingerprints

| Technique | CONFIRMED by (runtime) | INFERRED by (bundle/DOM) | Notes |
|---|---|---|---|
| GSAP core | `window.gsap.version`, `window.gsapVersions` | "Missing plugin? gsap.registerPlugin" | Bundled GSAP still installs `window.gsap` when it is absent, so the global is usually there |
| ScrollTrigger | `gsap.core.globals().ScrollTrigger`, `.pin-spacer` wrappers | "ScrollTrigger", "pinSpacing" | `ScrollTrigger.getAll()` gives start/end/pin/scrub (captured in report) |
| SplitText / Splitting / SplitType | many single-word/char `span`/`div` children; `.splitting`, `[data-split]` | "SplitText" | check `aria-label` on parent for a11y |
| Lenis | `window.lenisVersion`, `html.lenis`, `html.lenis-smooth` | "lenis-smooth" | options are not exposed: use measured half-life / lerp@60Hz |
| Locomotive Scroll v4 | `html.has-scroll-smooth`, `[data-scroll-container]` with transform | "locomotive-scroll" | v5 is Lenis-based, uses `data-scroll-speed` |
| GSAP ScrollSmoother | `#smooth-wrapper` / `#smooth-content`, global | "ScrollSmoother" | |
| three.js | `window.__THREE__` (revision) | "WebGLRenderer" | scene graph via `__THREE_DEVTOOLS__` hook (installed by capture) |
| React Three Fiber | three.js + React root, canvas inside React tree | "@react-three/fiber" rarely survives minify | |
| OGL / regl / raw WebGL | WebGL context but no `__THREE__`/PIXI/BABYLON | short custom shaders, `new Renderer({dpr` | treat as custom engine |
| PixiJS | `window.PIXI` or `__PIXI_APP__` | "PixiJS" banner | 2D WebGL: image effects, displacement |
| Rive / Lottie / Spline | `.riv`, Lottie JSON, `.splinecode` requests; `<lottie-player>`, `<spline-viewer>` | package names | designer-authored animation; spec should say "authored asset" |
| Barba / Swup / Taxi / Highway | `data-barba`, `#swup`, `data-taxi` | names | SPA-style page transitions |
| View Transitions | `startViewTransition` in JS, `view-transition-name` / `@view-transition` in CSS | | native, MPA-capable |
| CSS scroll-driven animations | `animation-timeline` / `view-timeline` rules | | zero-JS scroll effects |
| Custom cursor | `cursor: none` on body + fixed element following pointer | mousemove + lerp code | report §6 measures lag |
| Draco / KTX2 / Basis | decoder wasm/js requests | "DRACOLoader", "KTX2Loader" | compressed 3D assets pipeline |
| Postprocessing | shaders named *Pass/*Effect, extra full-screen draws | "EffectComposer", "EffectPass" | bloom, grain, CA, DOF |

## Deep probes (when the report leaves a concrete gap)

Run these in DevTools console on the reference (or via Playwright `page.evaluate`).

```js
// Every running animation with timing (CSS, transitions, WAAPI)
document.getAnimations().map(a => ({ n: a.animationName || a.transitionProperty, ...a.effect.getTiming(), el: a.effect.target }))

// GSAP: all tweens incl. nested, with vars
gsap.globalTimeline.getChildren(true, true, true).map(t => ({ d: t.duration(), ease: t.vars.ease, vars: t.vars, targets: t.targets?.() }))
ScrollTrigger.getAll().map(s => ({ trigger: s.trigger, start: s.start, end: s.end, pin: !!s.pin, scrub: s.vars.scrub }))

// Slow everything down to watch choreography (GSAP + CSS/WAAPI)
gsap.globalTimeline.timeScale(0.2); document.getAnimations().forEach(a => a.playbackRate = 0.2)
```

- DevTools **Animations panel**: scrub CSS/WAAPI animations, read bezier curves exactly.
- DevTools **Performance panel** (with screenshots): real GPU frame times, long tasks, layout/paint per frame.
- DevTools **Rendering → Paint flashing / Layer borders**: what repaints, what is composited.
- **Spector.js** (browser extension): capture one WebGL frame → every draw call, shader, texture, render target
  (reveals post-processing chains and render-to-texture tricks).
- **Source maps**: if `//# sourceMappingURL` resolves, original module names/code are visible
  (study only).

## Bundle-level analysis with REA (optional, evidence-grade)

The `reverse-engineer-anything` (REA) tool gives hashed, citable evidence for static code questions.
Its browser scenarios cannot scroll, hover or record frames, and default to reduced motion, so
use it only for the code layer:

```bash
# 1) capture with response bodies (needed for script export)
npx -y rea-agents@latest capture-browser-scenario scenario.json
#    scenario.json: {"browser":{"mode":"launch","executable_path":"<abs chrome path>"},
#      "start_url":{"url":"https://ref.example/"},
#      "environment":{"reduced_motion":"no-preference","viewport":{"width":1440,"height":900}},
#      "actions":[{"step_id":"settle","action":"wait_for_timeout","duration_ms":6000}],
#      "capture":{"events":["network"],"network":{"response_body":true}}}
# 2) export scripts, 3) static analysis / feature trace
npx -y rea-agents@latest export-web-scripts <abs capture.json> <abs new dir>
npx -y rea-agents@latest analyze-javascript-application <abs dir> --json
```

Cite REA `evidence_id`s in the spec when you rely on them.

## Labelling rules

- Bundle string only → `INFERRED`. Runtime global, DOM marker owned by the library, introspected
  object → `CONFIRMED`.
- Visual similarity ("looks like a transmission material") → `INFERRED` until shader source or
  material type confirms it.
- An absence is only `CONFIRMED` if the probe could have seen it (e.g. no `__THREE__` does not
  rule out three.js in a worker or iframe).
