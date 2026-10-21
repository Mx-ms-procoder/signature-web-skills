# Decode sheet: four lenses

Work through the lenses in order. Every answer gets an evidence label and a pointer
(report section, screenshot file, timestamp in `session.webm`, shader file). Copy this sheet into
`DECODE.md` next to the run.

## Lens 1: Creative Director (why it feels expensive)

| Question | How to answer |
|---|---|
| One-sentence concept: what is the site *about* emotionally? | Contact sheet + copy of headings (report §5) |
| Dramaturgy: map each storyboard step to a beat (hook → build → reveal → proof → release → call to action) | `shots/step-XX.jpg`; note where intensity peaks |
| Pacing: how many viewports per beat? Where does the page breathe (static, quiet sections)? | storyboard diffs (`report.json.storyboard[].diff`), pins in vh |
| Contrast budget: what is loud (one hero element, one accent colour) and what is deliberately quiet? | screenshots, colour tokens |
| Signature moment: the single interaction people remember | filmstrip, video, hover/cursor findings |
| Restraint: what did they *not* animate? | elements without transitions in §3 |
| Typography as image: scale contrast (largest / body size), tracking, line-height, case | report §5 typography table |
| Brand world: palette (bg/text/accent), material language (glossy 3D, grain, flat, glass) | §5 colours + §4 materials/shader techniques |

Output: 5–8 **design principles** written as transferable rules, e.g.
"One kinetic element per viewport; everything else waits." Not "blue crosses floating".

## Lens 2: Motion Designer (how it moves)

| Token / pattern | Source in report |
|---|---|
| Scroll physics: native / lerp smooth (lerp, settle ms) / virtual | §2 |
| Duration scale (short UI 150–300 ms, reveals 600–1200 ms, hero 1.2–2 s) | §3 transitions, GSAP tweens, CSS durations |
| Easing families (out-expo/quart for entrances, inOut for scrubbed transforms, back for playful) | §3 easing fits (respect rmse/confidence), CSS easings, GSAP eases |
| Stagger interval and order (chars/words/lines, left→right, centre-out) | §3 staggers, filmstrip |
| Entrance vocabulary: masked line rise, fade+translate, clip-path wipe, scale-from-0.9, blur-in | channels: opacity/translateY/clipPath/filter/scale |
| Scroll coupling: triggered (time-based) vs scrubbed vs pinned scenes | driver column, pins, ScrollTriggers |
| Continuity: do elements travel between sections / pages (shared element, persistent canvas)? | video, canvas `position: fixed` |
| Idle life: ambient motion when nobody scrolls (noise, float, marquee) | perf idle draw calls, running animations |
| Micro-interactions: hover (scale, colour, underline), magnetic, cursor follower lag | §6 |
| Intro choreography: preloader length, order of reveals, time to interactive content | `filmstrip/` timestamps |

Output: a **motion token table** (durations, easings, stagger, distances, scroll physics) and a
**choreography list** per section.

## Lens 3: 3D / WebGL developer

| Question | Source |
|---|---|
| Renderer: library + version, WebGL1/2/WebGPU, pixel ratio clamp, tone mapping, colour space | §1, §4 renderer |
| Scene: object counts, instancing, geometry types, vertex budget, lights, environment map | §4 scenes |
| Materials: built-in PBR vs custom ShaderMaterial; custom uniforms reveal inputs (uTime, uMouse, uScroll, uProgress) | §4 materials, uniforms, `shaders/*.glsl` |
| Shader techniques: noise/fbm, SDF, fresnel, transmission, grain, chromatic aberration, bloom | §4 shader table (INFERRED from source keywords: read the file to confirm) |
| Post-processing chain | bundle signatures (EffectComposer/postprocessing) + shader names |
| Input mapping: mouse → uniform (with lerp?), scroll → camera/progress, physics | uniforms, cursor findings, video |
| Canvas integration: fixed full-screen behind DOM, per-section canvases, DOM-synced planes | §4 canvases (position, z-index, pointer-events) |
| Assets: GLB/Draco, KTX2/Basis textures, HDR/EXR env maps, sizes | §7 heavy assets |
| Cost: draw calls/frame idle vs scroll, frame p95 (check GPU string!) | §7 |

Output: **scene spec** (objects, materials, lighting, post, inputs, budgets) and a WebGL fallback.

## Lens 4: Senior Frontend Engineer

| Question | Source |
|---|---|
| Framework, rendering mode (SSR/SSG/SPA), routing/page transitions | §1 frameworks, Barba/Swup/View Transitions signatures |
| Scroll architecture: native+Lenis+ScrollTrigger / virtual / CSS scroll-driven | §2, §3 |
| Loading strategy: preloader, lazy media, video posters, font loading | §7 network, filmstrip, media inventory |
| Responsive strategy: breakpoints, what is removed/simplified on mobile (canvas? pins?) | §5 breakpoints, mobile section |
| Accessibility: reduced motion, focus, semantics, contrast, alt text | §7 |
| Performance budget: transfer, JS, long tasks, CLS, LCP | §7 |
| Risks for reproduction: licences (fonts, models, GSAP plugins), CSP, browser support | your judgement, label INFERRED |

Output: **architecture decision** for the target project and a list of risks.

## Turning observations into principles

Write each principle as *observation → principle → how we apply it*:

> MEASURED: all text reveals 1.0–1.2 s expo.out, 60–80 ms word stagger, triggered at ~80 % viewport.
> Principle: entrances are slow and decisive, never bouncy; text arrives as a sentence, not as letters.
> Apply: `--dur-reveal: 1.1s; --ease-out: cubic-bezier(.16,1,.3,1); stagger 70 ms by word`.
