---
type: technique
tags: [motion, scroll, parallax, pin, scrub]
related: ["[[choosing-motion]]", "[[transitions-zoom-slide]]", "[[performance-a11y]]", "[[motion-tropes]]"]
---

# Scroll-driven motion

Scroll is the user's hand on the timeline. Use it when the subject has an order (process, day,
story, journey). Don't use it to make ordinary sections fade in.

## Ladder (stop at the first rung that works)

1. **No animation, good layout.** Sticky elements (`position: sticky`) already create "pinning" for free.
2. **CSS scroll-driven animations** (native, off main thread):
   ```css
   @supports (animation-timeline: view()) {
     .step { animation: rise linear both; animation-timeline: view(); animation-range: entry 10% cover 40%; }
   }
   @keyframes rise { from { opacity: .2; translate: 0 2rem; } }
   @media (prefers-reduced-motion: reduce) { .step { animation: none; } }
   ```
   Chromium and Safari ship it; Firefox still behind a flag in stable (mid-2026) → always inside
   `@supports`, page must be complete without it.
3. **Small JS scrub:** measure keyframes from the DOM, map `scrollY → value`, damp by half-life
   (code in `../../3d-recipes.md`). Right for driving a canvas/3D state.
4. **GSAP ScrollTrigger** (now free incl. all plugins): complex pins, nested timelines, many
   coordinated tweens. Worth its weight only when rungs 2–3 get messy.

## Patterns and when they fit

| Pattern | Fits when | Slop when |
|---|---|---|
| **Pin + scrub** (section stays, content changes) | a process with steps that belong to one object (assembly, a day, a before/after) | used for a feature list |
| **Scroll = time** | the product is about time (planning, history, a build) | time has no meaning in the subject |
| **Parallax** | real depth exists (landscape, layered materials), subtle (≤ 10 % speed difference) | decorative layers floating everywhere; vestibular trigger → off under reduced motion |
| **Horizontal scroll section** | the content is a strip by nature (timeline, rail, gallery of a sequence) | used to look fancy; breaks trackpad/keyboard expectations |
| **Reveal on enter** | once, for the first appearance of a key element | same fade-up on every block (top AI tell) |
| **Progress indicator** | long reading, steps | decoration |

## Rules

- **Read line:** values shown must match the text being read (≈ 30 % from top; below sticky media on phones).
- **No scroll hijacking** for content pages. Smooth-scroll libraries (Lenis) only when the concept
  needs inertia (heavy 3D scrubbing) and never as a default; native scroll must still work with
  keyboard, find-in-page and anchors.
- **Jumps:** derive state from position, not from enter events (nav links skip sections).
- Reduced motion: keep the *state* changes (they carry content), drop the interpolation.
