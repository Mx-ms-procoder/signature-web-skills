---
type: anti-pattern
tags: [slop, motion, tropes]
related: ["[[choosing-motion]]", "[[effects]]", "[[scroll-driven]]"]
---

# Motion and effect tropes (read as template or AI-made)

Static tells (palette, type, layout, copy) are catalogued in `../../../third_party/avoid-ai-design/ai-tells-catalog.md`
and checked by the scanners. This note covers what moves.

| Trope | Why it reads as template | What to do instead |
|---|---|---|
| Same fade-up on every section | motion with no information; the #1 generated-page tell | one orchestrated moment; static rest |
| Count-up numbers | animates numbers that are usually invented | show real numbers still; animate only computed values that change with input |
| Cursor follower dot / blob | agency default since ~2019; no meaning, absent on touch | a cursor only if it is a tool of the subject |
| Magnetic buttons | default on portfolios | clear button states |
| Default smooth scroll (Lenis on every page) | fights native scroll, a11y cost | native scroll; inertia only for heavy scrubbing |
| Floating 3D blobs / glass spheres / particle fields | "abstract tech" fits any brand | the business's own object or no 3D |
| Gradient mesh or aurora background drifting | a mood with no subject | colours from real materials, still |
| Infinite logo marquee | usually fake logos; motion as filler | real references, still, with consent |
| Auto-advancing hero slider | users miss slides; needs pause | one hero; strip with scroll-snap if browsing is needed |
| Text scramble / typewriter headline | decoding motif on non-decoding subjects | line reveal once, or none |
| Parallax on every image | vestibular trigger, no depth meaning | parallax only where depth exists, subtle |
| Page curtain wipes in brand colour | delay with no meaning | shared-element transition or none |
| Hover tilt on all cards | cards are already a tell | fewer cards; meaningful hover state |
| Lottie stock icons (rocket, chart, handshake) | seen on thousands of sites | drawn for this subject or none |

Test: would the effect survive the swap test (criteria A3)? If it fits a bakery, a SaaS and a law
firm equally, it is a trope.
