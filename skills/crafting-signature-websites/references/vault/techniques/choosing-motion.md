---
type: technique
tags: [motion, 3d, 2d, decision]
related: ["[[3d-webgl]]", "[[2d-svg-canvas]]", "[[scroll-driven]]", "[[transitions-zoom-slide]]", "[[motion-graphics]]", "[[type-in-motion]]", "[[effects]]", "[[micro-interactions]]", "[[motion-tropes]]"]
---

# Choosing motion: from the subject's verb to the form

Motion is slop when it decorates; it is craft when it **shows a change that exists in the subject**.
Find the verb first, then the form. No verb → no motion (typography and pacing carry the page).

## Step 1: what changes in this subject?

| The subject's verb | Motion form that shows it | Example from the demos / refs |
|---|---|---|
| open / close, reveal what is inside | hinge, door, lid, cut-away, exploded view | breaker box door opens ([[3d-webgl]]) |
| switch state (on/off, before/after) | discrete state change, wipe/compare slider | breakers switch per section |
| happen over time (a day, a season, a build) | scroll = time, scrubbed timeline, light/colour temperature shift | Taktplan clock 06:00→17:00 |
| move through space (routes, terrain, rooms) | camera path, drawn path, map | vans on contour map |
| assemble / be made (craft process) | sequence of stages, layer build-up, stop-motion-like steps | joinery from board to cabinet |
| untangle / become clear (people, decisions) | morph from chaos to order, one line through the page | red thread knot → line |
| grow / accumulate (data, savings) | count of real computed values, stacking, filling | km computed from the simulation |
| zoom into detail (material, quality) | scale-in on a real detail, macro photo, focus pull | wood grain, weld seam ([[transitions-zoom-slide]]) |
| compare / choose | side-by-side with synchronized motion | plan A vs plan B |

## Step 2: dimension

| Choose | When the subject … | Cost |
|---|---|---|
| **3D** ([[3d-webgl]]) | is a physical object, space, material or terrain; benefits from being turned, opened, flown over | ~170 KB gz three.js + GPU; needs fallback |
| **2D vector / canvas** ([[2d-svg-canvas]]) | is a plan, diagram, map, flow, document, signal | small; crisp; accessible as SVG |
| **Photo / video** | is real work, real people, real places (trades, coaching) | heavy; needs poster, captions, no autoplay sound |
| **Typography + layout only** ([[type-in-motion]]) | is ideas, voice, trust; motion would distract | cheapest, often the strongest |

## Step 3: who drives it

1. **User-driven** (scroll, click, drag) is preferred: it answers an action and stops when the user stops.
2. **Autonomous** motion only for one orchestrated moment (page load, a state the user asked for) or
   for information that is live. Anything looping must be pausable (WCAG 2.2.2) and quiet under
   `prefers-reduced-motion` (WCAG 2.3.3) → [[performance-a11y]].

## Step 4: budget the boldness

One signature motion per page. Everything else: short, functional transitions
([[micro-interactions]]). If you notice a second "wow" effect, delete one (Chanel rule).

## Red flags (→ [[motion-tropes]])
- The motion would look the same on a bakery, a SaaS and a law firm.
- You chose the library before the verb.
- Motion explains nothing a static frame would not.
