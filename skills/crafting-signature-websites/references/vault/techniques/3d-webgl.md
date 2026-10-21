---
type: technique
tags: [3d, webgl, webgpu, three.js]
related: ["[[choosing-motion]]", "[[effects]]", "[[performance-a11y]]", "[[motion-tropes]]"]
---

# 3D (three.js / WebGL / WebGPU)

Build recipes with code: `../../3d-recipes.md`. This note is about *when* and *what*.

## 3D earns its place when it is the story or the navigation

| Play (cheap → costly) | Fits | Example |
|---|---|---|
| One lit hero object that reacts to the content | the business works on/with a physical thing | breaker box whose breakers follow the sections |
| Object you open, cut, explode | quality is inside (joints, wiring, layers) | door opens, cable routing visible |
| Map / terrain with data | location, routes, service area | contour map with vans |
| Document-anchored object | an idiom or a line through the page | red thread tied to headings and CTA |
| Scene per item / rooms | a few flagship items worth a room each | product pavilion |
| Playable loop | campaigns; the brand is play | branded mini-game |

**Not 3D:** floating blobs, particle fields, glass spheres, a rotating logo, "abstract tech" — none says
anything about the business ([[motion-tropes]]).

## Art direction rules

- Materials and colours come from the real thing (RAL, wire colours, wood species, paper), not "premium dark".
- Light like a product photographer: key + fill, soft shadow; avoid default bloom/glow.
- Text inside 3D is drawn from the page's own fonts (CanvasTexture after `fonts.load` per weight).
- Camera: framed by computed fit, not by trial; leave room for the text column (`setViewOffset`).
- Procedural geometry beats downloaded models for small, crisp objects (no asset licence, tiny transfer).
  For organic forms use glTF + Draco/meshopt + KTX2 and budget it.

## Technology choice (2026)

- `WebGLRenderer` from a vendored `three.module.min.js`: widest support, no build step.
- `WebGPURenderer` + TSL: write shaders once, falls back to WebGL 2 automatically; WebGPU now in
  Chrome, Safari and Firefox (Windows, Apple Silicon); worth it for heavy particles/compute.
- OGL / raw WebGL: tiny single-effect shaders (a background, an image distortion).
- Spline/embedded viewers: fast to make, heavy and generic-looking; avoid for signature work.

## Budgets
Draw calls < 100 (instancing for repeats), DPR ≤ 2 (1.5 phones), shadows desktop only,
render on demand, 0 draws when idle, total page ≤ 3 MB. Always: HTML content complete,
designed fallback, reduced-motion = final state.
