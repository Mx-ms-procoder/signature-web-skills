# 3D and motion recipes (three.js, no build step)

Each recipe exists because a real build needed it. Example builds: `demos/elektro` (object you open),
`demos/taktplan` (map + simulated day), `demos/weber` (thread anchored to the document).

## Setup that survives a strict CSP

- Vendor `node_modules/three/build/three.module.min.js` next to the site (~170 KB gzip) and
  `import * as THREE from '../vendor/three.module.min.js'`. No CDN, no import map needed.
- Self-host fonts (`@fontsource*` packages ship woff2); one `<link rel=preload>` for the display face.
- **Progressive enhancement:** the HTML contains the full content plus a designed fallback (SVG, CSS line).
  JS adds `html.gl` only after `new THREE.WebGLRenderer()` succeeded; CSS shows the canvas only under `.gl`.

## Render loop

```js
let raf = 0, last = performance.now();
const kick = () => { if (!raf && visible) raf = requestAnimationFrame(frame); };
function frame(now) {
  raf = 0;
  const dt = Math.min((now - last) / 1000, 0.05); last = now;
  // frame-rate independent damping by half-life (seconds); reduced motion snaps
  const k = reduce ? 1 : 1 - Math.pow(0.5, dt / 0.12);
  value += (target - value) * k;
  renderer.render(scene, camera);
  if (Math.abs(target - value) > 1e-3) kick();   // render on demand, stop when settled
}
```
- `renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.5 : 2))`; shadow maps only on desktop.
- Pause with an `IntersectionObserver` on the canvas host or the story section.
- Idle animation (pulses, flowing textures) only when it carries meaning; otherwise drive it from scroll delta.

## Mapping the page to the scene (pick by concept)

| Concept | Mapping | Example |
|---|---|---|
| Discrete states per section | on scroll, derive the state from positions (`rows.filter(r => r.getBoundingClientRect().top < innerHeight / 2).length`); the loop eases toward it. Not from IntersectionObserver enter events: a nav jump skips them and leaves a stale state | breaker switches on per service row |
| Continuous scrub (time, progress) | keyframes measured from the DOM: `{ y: el.top + scrollY - innerHeight * readLine, t }`, piecewise-linear `timeAt(scrollY)`, damped | clock 06:00→17:00 |
| Object attached to the document | orthographic camera in CSS px: `left 0, right W, top H/2, bottom -H/2`, `camera.position.y = -scrollY - H/2`; build geometry from `getBoundingClientRect() + scrollY` of real elements | thread loops each heading and the CTA |

**Read line:** the value shown must match the text the reader sees. Put the keyframe where the entry's
heading is read (≈30 % from top on desktop; below any sticky canvas on mobile, ≈55 %).

## Camera that fits the content

```js
const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
const dist = Math.max(spanW / (2 * tan * visibleW / h), spanH / (2 * tan));
// a text column covers the left `col` px: shift the projection centre into the free area
camera.setViewOffset(w + col, h, 0, 0, w, h);
```
Recompute in a `ResizeObserver`; project HTML labels (`vec.project(camera)`) once per resize, not per frame.

## Techniques that read as "made for this subject"

- **Text on objects:** `CanvasTexture` drawn after `document.fonts.load()` for **every weight you draw with**
  (a missing weight silently falls back to a serif, only visible on first visit); redraw on state change.
- **Progressive paths:** `TubeGeometry` along a `CurvePath` of short `LineCurve3`s that follow the terrain;
  reveal with `geometry.setDrawRange(0, Math.floor(frac * tubularSegments) * radialSegments * 6)`.
- **Topographic terrain:** displaced `PlaneGeometry` + `ShaderMaterial` contour lines:
  `float f = abs(fract(h*k - .5) - .5) / fwidth(h*k); line = 1. - min(f, 1.);` fade edges into the sky colour.
- **Material detail:** tiny canvas textures (two-ply twist stripes, green-yellow PE stripes) repeated along a tube.
- **Cheap soft shadow (ortho):** the same geometry, dark, 13 % opacity, offset (4, -6) and pushed back in z.
- **Simulated story data:** a deterministic simulation drives the scene *and* fills the numbers in the copy
  (`[data-km]`); the copy says what was computed and how. If the simulation changes, rewrite the copy to match.

## Fallbacks and accessibility

- Canvas `aria-hidden="true"`; every fact also exists as text. Clicking 3D objects only shortcuts to the text.
- `prefers-reduced-motion`: final state immediately (door open, knot untangled), no idle motion, scrubbing still works by jumping.
- No WebGL: the fallback is designed (drawn board, CSS thread line), not an empty box.

## Mobile pitfalls seen in practice

- `main { position: relative; z-index: 1 }` creates a stacking context: a later section can no longer cover a
  fixed canvas. On mobile set `z-index: auto` and give the covering section its own `z-index`.
- A fixed header over a fixed canvas bleeds over later sections: make it `position: absolute`.
- A sticky canvas on top + story below: the reading line must sit below the canvas.
- Size canvases by width on phones (`height: min(62svh, 118vw)`), or the object floats in empty space.
