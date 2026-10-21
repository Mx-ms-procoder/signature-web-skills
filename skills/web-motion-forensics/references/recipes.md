# Implementation recipes

Each recipe: when to use, code that works, and the reduced-motion / fallback / performance path.
Versions verified: GSAP 3.15 (all plugins free incl. SplitText), Lenis 1.3, three.js r186.
Pick the smallest recipe that reaches the measured feel. CSS before JS, JS before WebGL.

## R0. No-build, CSP-safe module setup (`default-src 'self'`)

Inline import maps are inline scripts and get blocked by a strict CSP. Vendor the ESM builds and
import them by relative path instead:

```bash
mkdir -p vendor/gsap vendor/three-addons
cp node_modules/gsap/*.js vendor/gsap/                       # ESM build, relative imports only
cp node_modules/lenis/dist/lenis.mjs node_modules/lenis/dist/lenis.css vendor/
cp node_modules/three/build/three.module.js node_modules/three/build/three.core.js vendor/
cp node_modules/three/examples/jsm/environments/RoomEnvironment.js vendor/three-addons/
# three addons import the bare specifier 'three' → rewrite (no import map under strict CSP)
sed -i "s#from 'three';#from '../three.module.js';#" vendor/three-addons/*.js
```

```js
// main.js (loaded with <script type="module" src="main.js">)
import { gsap } from './vendor/gsap/index.js';
import { ScrollTrigger } from './vendor/gsap/ScrollTrigger.js';
import Lenis from './vendor/lenis.mjs';
import * as THREE from './vendor/three.module.js';         // imports ./three.core.js relatively
```

Self-host fonts. No CDN. Ship only what you import (three.module+core ≈ 1.4 MB raw, ~330 kB gzip:
a real cost; prefer CSS/2D recipes when 3D is not central to the story).

## R1. Motion tokens first

```css
:root {
  --ease-out: cubic-bezier(0.16, 1, 0.3, 1);      /* expo.out: decisive entrances */
  --ease-in-out: cubic-bezier(0.65, 0, 0.35, 1);  /* power2.inOut: transforms, scrubbed */
  --dur-micro: 220ms; --dur-reveal: 1100ms; --dur-hero: 1600ms;
  --stagger-word: 70ms; --reveal-distance: 0.6em;
}
@media (prefers-reduced-motion: reduce) {
  :root { --dur-micro: 0ms; --dur-reveal: 0ms; --dur-hero: 0ms; --stagger-word: 0ms; }
}
```

JS reads the same values: `getComputedStyle(document.documentElement).getPropertyValue('--dur-reveal')`.

## R2. Smooth scroll (Lenis) synced with ScrollTrigger

Use when the reference measured a JS smooth scroll (report §2). Lenis damps with
`1 − exp(−lerp · 60 · dt)` per frame, so **`lerp = ln 2 / (60 · half-life in s)`**: the report prints
it as `lenisLerpOption`. Calibrated in testing: lerp 0.1 ⇒ measured half-life 116 ms (formula: 115 ms),
lerp 0.17 ⇒ 69 ms (formula: 68 ms). Do not copy the per-frame factor: it depends on the display rate.

```js
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
gsap.registerPlugin(ScrollTrigger);
let lenis = null;
if (!reduce) {
  lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, smoothWheel: true }); // touch stays native
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}
```

Include `lenis.css` (`html.lenis { height: auto }`, `.lenis-stopped { overflow: hidden }`). Anchor links:
`lenis?.scrollTo(target)` else native `scrollIntoView`. Never smooth-scroll when reduced motion is on.

## R3. Split-text reveal with stagger (accessible)

```js
import { SplitText } from './vendor/gsap-esm/SplitText.js';
gsap.registerPlugin(SplitText);
document.querySelectorAll('[data-reveal]').forEach((el) => {
  if (reduce) return;                                      // text stays visible
  const split = SplitText.create(el, { type: 'lines,words', mask: 'lines', aria: 'auto' });
  gsap.from(split.words, {
    yPercent: 110, opacity: 0, duration: 1.1, ease: 'expo.out', stagger: 0.07,
    scrollTrigger: { trigger: el, start: 'top 80%', once: true },
  });
});
```

- `mask: 'lines'` = overflow-clipped line wrappers (the "rising from a slot" look).
- `aria: 'auto'` puts `aria-label` on the split element and hides the pieces. Only valid on elements
  that may be named (headings, links, buttons). On `<p>`/`<span>`/`<div>` it is an axe
  `aria-prohibited-attr` violation (found in testing): use `aria: 'none'` there (word spans stay readable).
- Hide-before-JS flash: start hidden only under `.js` class set in a module, never in plain CSS.
- Re-split on resize (`autoSplit: true` + `onSplit`) when lines matter.

## R4. Pinned, scrubbed scene (and horizontal scroll)

```js
const track = document.querySelector('.h-track');
gsap.to(track, {
  x: () => -(track.scrollWidth - innerWidth), ease: 'none',
  scrollTrigger: { trigger: '.h-pin', pin: true, scrub: 1, end: () => '+=' + (track.scrollWidth - innerWidth), invalidateOnRefresh: true },
});
```

- `scrub: 1` = 1 s catch-up smoothing (feels like the reference's lag; `true` = locked).
- Mobile: disable pin under 768 px with `gsap.matchMedia()` and stack the cards vertically.
- Reduced motion: no pin, normal vertical layout.

CSS-only alternative (no JS, progressive): `position: sticky` + scroll-driven animation:

```css
@supports (animation-timeline: view()) {
  .card { animation: rise linear both; animation-timeline: view(); animation-range: entry 0% cover 40%; }
  @keyframes rise { from { opacity: 0; transform: translateY(8vh) scale(.96); } }
}
```

## R5. Parallax layers

```js
gsap.utils.toArray('[data-speed]').forEach((el) => {
  const s = parseFloat(el.dataset.speed);                  // 0.5 = half scroll speed (report §3 speedFactor)
  gsap.to(el, { yPercent: (1 - s) * 50, ease: 'none', scrollTrigger: { trigger: el.parentElement, start: 'top bottom', end: 'bottom top', scrub: true } });
});
```

Animate `transform` only. Keep parallax subtle (0.8–1.2) on text, stronger (0.4–0.7) on imagery.
Give parallax layers `will-change: transform` when they contain expensive paint (large blurs,
box-shadows, gradients): measured in testing, scroll p95 went from 42 ms to 14 ms because the layer
stopped repainting every frame. Promote only the few moving layers, not whole sections (GPU memory).

## R6. WebGL hero scene (three.js) with full lifecycle

```js
export function createScene(canvas, { reduce }) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));   // DPR clamp: biggest perf lever
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
  camera.position.set(0, 0, 12);
  // ... build meshes (see R7) ...
  const pointer = new THREE.Vector2(), smooth = new THREE.Vector2();
  addEventListener('pointermove', (e) => pointer.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), { passive: true });
  const resize = () => { const { clientWidth: w, clientHeight: h } = canvas; renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix(); };
  new ResizeObserver(resize).observe(canvas); resize();
  let visible = true, raf = 0; const clock = new THREE.Clock();
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) loop(); }).observe(canvas);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) loop(); });
  function loop() {
    cancelAnimationFrame(raf);
    if (!visible || document.hidden) return;                // pause offscreen / hidden tab
    const dt = Math.min(clock.getDelta(), 1 / 30);
    smooth.lerp(pointer, 1 - Math.exp(-6 * dt));           // frame-rate independent damping
    // update(dt, smooth, scrollProgress)
    renderer.render(scene, camera);
    if (!reduce) raf = requestAnimationFrame(loop);         // reduced motion: render once, static
  }
  loop();
  return () => { cancelAnimationFrame(raf); renderer.dispose(); };
}
```

Fallback: test `canvas.getContext('webgl2')` first; without it show a designed static image (not an
empty box). Put the canvas behind DOM with `pointer-events: none` unless it is interactive, and give
it `aria-hidden="true"`; the story must be told in DOM text too.

## R7. Instanced objects with pointer repulsion (cheap "physical" field)

One `InstancedMesh` = one draw call for hundreds of objects.

```js
const COUNT = 60, geo = new THREE.TorusKnotGeometry(0.5, 0.18, 96, 16);
const mat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.25, clearcoat: 1 });
const mesh = new THREE.InstancedMesh(geo, mat, COUNT); scene.add(mesh);
const pos = [], vel = [], home = [], rot = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(1, 1, 1);
for (let i = 0; i < COUNT; i++) { const h = new THREE.Vector3().randomDirection().multiplyScalar(2 + Math.random() * 3); home.push(h); pos.push(h.clone()); vel.push(new THREE.Vector3()); rot.push(new THREE.Euler(Math.random() * 6, Math.random() * 6, 0)); }
const p3 = new THREE.Vector3();
function update(dt, pointer) {
  p3.set(pointer.x * 6, pointer.y * 4, 0);
  for (let i = 0; i < COUNT; i++) {
    const d = pos[i].clone().sub(p3), dist = Math.max(d.length(), 0.3);
    vel[i].addScaledVector(d.normalize(), (dt * 12) / (dist * dist));   // repulsion
    vel[i].addScaledVector(home[i].clone().sub(pos[i]), dt * 2.5);      // spring home
    vel[i].multiplyScalar(Math.exp(-3 * dt));                          // damping
    pos[i].addScaledVector(vel[i], dt);
    rot[i].x += dt * 0.2; rot[i].y += dt * 0.15;
    mesh.setMatrixAt(i, m.compose(pos[i], q.setFromEuler(rot[i]), s));
  }
  mesh.instanceMatrix.needsUpdate = true;
}
```

Lighting: `RoomEnvironment` + `PMREMGenerator` gives studio reflections without an HDR download.

## R8. Custom shader plane (noise gradient / image distortion)

```js
const material = new THREE.ShaderMaterial({
  uniforms: { uTime: { value: 0 }, uPointer: { value: new THREE.Vector2() }, uProgress: { value: 0 } },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
  fragmentShader: `precision highp float; varying vec2 vUv; uniform float uTime; uniform vec2 uPointer; uniform float uProgress;
    float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
    float n(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
      return mix(mix(h(i),h(i+vec2(1,0)),u.x), mix(h(i+vec2(0,1)),h(i+vec2(1,1)),u.x), u.y); }
    void main(){ vec2 uv = vUv; float d = distance(uv, uPointer*.5+.5);
      float f = n(uv*3. + uTime*.08) + .5*n(uv*6. - uTime*.05);
      vec3 col = mix(vec3(.06,.07,.1), vec3(.23,.36,1.), smoothstep(.3,1.1,f + .3*(1.-d) + uProgress*.3));
      col += (h(uv*1000.+uTime)-.5)*.04;                       // film grain against banding
      gl_FragColor = vec4(col,1.); }`,
});
```

Write your own shaders; use captured ones only to understand the technique.

## R9. Page transitions

Multi-page site, no framework: cross-document View Transitions (Chromium, Safari 18.2+), others
just navigate normally.

```css
@view-transition { navigation: auto; }
::view-transition-old(root) { animation: 400ms var(--ease-in-out) both fade-out; }
::view-transition-new(root) { animation: 600ms var(--ease-out) both rise-in; }
.hero-title { view-transition-name: hero-title; }          /* shared element morph */
@media (prefers-reduced-motion: reduce) { ::view-transition-group(*), ::view-transition-old(*), ::view-transition-new(*) { animation: none; } }
```

SPA: `document.startViewTransition(() => swapDom())`, or Barba/Swup when the reference persists a
WebGL canvas across pages (the canvas must live outside the swapped container).

## R10. Cursor follower and magnetic buttons (pointer devices only)

```js
if (matchMedia('(hover: hover) and (pointer: fine)').matches && !reduce) {
  const dot = document.querySelector('.cursor'); let x = 0, y = 0, tx = 0, ty = 0;
  addEventListener('pointermove', (e) => { tx = e.clientX; ty = e.clientY; }, { passive: true });
  gsap.ticker.add((_, dtMs) => { const k = 1 - Math.exp(-dtMs / 60); x += (tx - x) * k; y += (ty - y) * k; dot.style.transform = `translate3d(${x}px,${y}px,0)`; });
  document.querySelectorAll('[data-magnetic]').forEach((b) => {
    b.addEventListener('pointermove', (e) => { const r = b.getBoundingClientRect(); gsap.to(b, { x: (e.clientX - r.left - r.width / 2) * 0.3, y: (e.clientY - r.top - r.height / 2) * 0.3, duration: 0.4, ease: 'power3.out' }); });
    b.addEventListener('pointerleave', () => gsap.to(b, { x: 0, y: 0, duration: 0.7, ease: 'elastic.out(1, 0.4)' }));
  });
}
```

Keep the native cursor (or restore it on form fields), and keep `:focus-visible` outlines: keyboard
users never see the custom cursor.

## R11. Intro / preloader choreography

```js
const tl = gsap.timeline({ defaults: { ease: 'expo.out', duration: 1.2 } });
tl.from('.hero-title .word', { yPercent: 110, stagger: 0.06 })
  .from('.hero-sub', { opacity: 0, y: 20 }, '-=0.8')
  .from('.nav > *', { opacity: 0, y: -10, stagger: 0.05, duration: 0.8 }, '<0.2')
  .from('canvas.hero', { opacity: 0, duration: 1.6, ease: 'power2.out' }, 0);
if (reduce) tl.progress(1);
```

Content must be in the HTML (LCP element visible quickly); the intro animates *from* states, so a
JS failure leaves a readable page. Keep the whole intro under ~2 s.

## R12. Marquee / infinite ticker

CSS only: duplicate the content once, `animation: marquee 30s linear infinite` on `translateX(-50%)`,
`animation-play-state: paused` on hover/focus-within and under reduced motion, `aria-hidden` on the
duplicate.
