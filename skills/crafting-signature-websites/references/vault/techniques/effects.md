---
type: technique
tags: [effects, shaders, grain, blur, cursor, distortion]
related: ["[[choosing-motion]]", "[[3d-webgl]]", "[[motion-tropes]]", "[[performance-a11y]]"]
---

# Effects: shaders, grain, blur, cursor, distortion

An effect is justified only when it imitates a property of the subject's material or medium.

| Effect | Justified when it imitates … | Trope when … |
|---|---|---|
| **Grain / noise** | film, paper, plaster, stone the business really works with | added "to look human" on a SaaS page |
| **Image distortion on hover** (WebGL displacement) | liquid, heat, glass, fabric | on every thumbnail of a portfolio |
| **Blur / depth of field** | focus, attention, photography | glassmorphism on every card |
| **Contour / halftone / dither shaders** | maps, print, screens, old documents | generic "tech" backgrounds |
| **Light sweep / emissive glow** | electricity, screens, signage | neon glow behind headlines |
| **Custom cursor** | the cursor *is* a tool in the subject (a brush, a torch, a magnifier on material) | a dot that follows the pointer; touch devices have none |
| **Magnetic buttons** | almost never | default on agency sites |
| **Text scramble / glitch** | the subject is decoding, security, signal | anywhere else |
| **Mix-blend / inverted cursor** | ink, printing, overprint | decoration |

Implementation notes
- CSS first: `filter`, `backdrop-filter`, `mix-blend-mode`, SVG filters (`feTurbulence` for grain at 2–4 % opacity).
- One WebGL plane for an image effect: OGL or a tiny raw shader instead of a full three.js scene.
- Effects never carry text contrast; check WCAG contrast on the worst frame.
- Turn off under `prefers-reduced-motion` and when `navigator.hardwareConcurrency <= 4` or `saveData`.
