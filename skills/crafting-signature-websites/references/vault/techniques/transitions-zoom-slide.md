---
type: technique
tags: [motion, zoom, slide, page-transition, view-transitions, carousel]
related: ["[[choosing-motion]]", "[[scroll-driven]]", "[[performance-a11y]]", "[[motion-tropes]]"]
---

# Zoom, slide and page transitions

## Zoom

| Variant | Fits when | How (native first) |
|---|---|---|
| **Zoom into a real detail** (material, seam, grain, a screen region) | quality lives in details the eye cannot see at page scale (craft, hardware, data) | sticky container + `scale` driven by `view()` timeline or JS scrub; use a high-res image or 3D camera dolly, not CSS upscaling of a small image |
| **Shared-element zoom** (thumbnail grows into the detail page) | the user picks one item from many (projects, products) | View Transitions: same `view-transition-name` on thumbnail and detail hero |
| **Camera dolly in 3D** | spatial subject, moving from overview to part | camera position along a curve, scrubbed ([[3d-webgl]]) |
| **Map zoom** | geography matters (service area, routes) | 2D/3D map; label sizes stay constant |

Zoom is a vestibular trigger: under reduced motion cross-fade or cut instead.

## Slide

| Variant | Fits when | Avoid when |
|---|---|---|
| **Scroll-snap strip** (`scroll-snap-type: x mandatory`) | a set of peers to browse (projects, sessions, plans), touch-first | the items have an order the user must not miss → use a list |
| **Before/after wipe** | the work is a transformation (renovation, rewrite, redesign) | nothing changed visibly |
| **Step slide in a pinned stage** | a process told in steps of one object | steps are unrelated |
| **Auto-advancing carousel** | almost never: users miss content, WCAG 2.2.2 needs pause | default "hero slider" |

Native carousel parts now exist in Chromium (`::scroll-button()`, `::scroll-marker`); treat as enhancement.

## Page transitions

Same-origin multi-page sites get transitions without a framework:
```css
@view-transition { navigation: auto; }
::view-transition-old(root), ::view-transition-new(root) { animation-duration: 240ms; }
.project-hero { view-transition-name: project-hero; }  /* unique per page */
@media (prefers-reduced-motion: reduce) { ::view-transition-group(*) { animation: none; } }
```
Cross-document: Chromium 126+ and Safari 18.2+; Firefox has same-document only (mid-2026).
Unsupported browsers navigate normally, so it is safe progressive enhancement.

**Fits** when the transition carries meaning: the thing you clicked becomes the page (shared element),
or direction encodes hierarchy (deeper = slide in from right, back = slide out). **Slop** when every
page wipes with a coloured curtain unrelated to the brand. Keep 200–300 ms; never block input.
