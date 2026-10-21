---
type: technique
tags: [performance, accessibility, reduced-motion, wcag, budgets]
related: ["[[choosing-motion]]", "[[3d-webgl]]", "[[scroll-driven]]"]
---

# Performance and accessibility for motion-heavy sites

## Budgets (measured with web-motion-forensics capture + gate)
LCP ≤ 2.5 s, CLS ≤ 0.1, INP ≤ 200 ms, scroll frame p95 ≤ 33 ms (target 16.7), transfer ≤ 3 MB,
0 draw calls when idle, no horizontal overflow at 390 px, axe 0 serious/critical, tap targets ≥ 24 px.

## Motion and WCAG
- **2.2.2 Pause, Stop, Hide (A):** anything that moves automatically for > 5 s needs a pause/stop control.
- **2.3.3 Animation from Interactions (AAA):** motion triggered by interaction (scroll, hover) that is
  not essential must be disable-able. Parallax, zoom and page-turn effects are named vestibular
  triggers. Honour `prefers-reduced-motion`: keep states, drop interpolation; replace zoom/slide with fade or cut.
- **2.3.1 Three Flashes:** no flashing > 3 per second (glitch effects!).
- Content must not depend on motion: every fact also in text, canvas `aria-hidden`.

## Progressive enhancement ladder
1. HTML complete and readable without JS.
2. CSS layout + designed static visual (SVG/poster) as fallback.
3. JS adds `.js`; WebGL success adds `.gl`; only then hide the fallback.
4. Motion only after `prefers-reduced-motion` check; heavy effects only with enough device budget.

## Common performance traps
Rendering every frame while idle; DPR 3 on phones; real-time shadows on mobile; un-instanced
repeats; fonts drawn into textures before they load; videos without `preload="none"`;
scroll listeners doing layout reads in loops (batch reads, use rAF).
