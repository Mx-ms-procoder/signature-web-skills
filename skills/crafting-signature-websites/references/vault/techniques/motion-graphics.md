---
type: technique
tags: [motion-graphics, lottie, rive, video, after-effects]
related: ["[[choosing-motion]]", "[[2d-svg-canvas]]", "[[performance-a11y]]"]
---

# Motion graphics: Lottie, Rive, video, CSS

| Medium | Use when | Watch out |
|---|---|---|
| **CSS / Web Animations API** | UI states, a few shapes, one load sequence | cheapest; prefer it first |
| **SVG + JS** | diagrams and lines that must stay text-accessible | keep under ~200 nodes animated at once |
| **Lottie / dotLottie** | a designer's After Effects sequence played linearly (explainer, icon morph) | JSON can be large; use `.lottie`; lazy-load; pause offscreen |
| **Rive** | interactive, stateful graphics (idle → hover → success), small files, own renderer | runtime ~ wasm; design in Rive editor; state machine must not hide content |
| **Video (MP4/WebM, AV1)** | real footage of real work: hands, tools, sites, sessions | `muted playsinline`, poster frame, no autoplay with sound, captions; ≤ 2–4 MB per loop, `preload="none"` below the fold |
| **Image sequence on canvas** | scrubbed product turntables from renders | heavy; only when 3D is not possible |

Rules
- Motion graphics explain; they do not replace the copy. Every animated claim also exists as text.
- One visual language: if icons morph, all icons are from the same hand and grid.
- Loops longer than 5 s need a pause control (WCAG 2.2.2) and stop under reduced motion.
- Stock Lottie libraries look like stock: the same 12 "rocket/chart/handshake" files appear on thousands of sites.
