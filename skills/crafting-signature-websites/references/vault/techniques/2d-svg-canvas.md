---
type: technique
tags: [2d, svg, canvas, illustration, diagram]
related: ["[[choosing-motion]]", "[[motion-graphics]]", "[[3d-webgl]]"]
---

# 2D: SVG, canvas, illustration

2D is the right medium for things that are already flat in reality: plans, forms, maps,
schematics, signatures, signage, handwriting, timetables. It is cheaper, crisper and more
accessible than 3D.

| Technique | Fits | Native implementation |
|---|---|---|
| **Path drawing** (`stroke-dashoffset`) | routes, wiring, a signature, a process line | SVG + CSS/JS; tie progress to scroll or to a click |
| **Diagram that assembles** | how a service works (inputs → steps → result) | SVG groups revealed in order; real labels as `<text>` (readable, translatable) |
| **Live data in 2D** | numbers the page actually computes (prices, distances, durations) | canvas or SVG; values also as text |
| **Stamps, forms, labels** | the trade prints these (invoices, inspection protocols, label strips) | HTML/CSS with the trade's real layout grid, not a "paper texture" filter |
| **Illustration** | people or feelings where photos would be stock | commissioned or drawn style with a reason; one consistent hand |
| **Generative 2D** (noise fields, grids) | the subject is a system/pattern (weaving, tiling, acoustics) | canvas; seeded so it is stable between visits |

Rules
- Draw from the subject's own documents (Stromkreisverzeichnis, Fahrtenbuch, Aufmaß, Schnittplan).
- Text stays text: labels in SVG `<text>` or HTML, never baked into bitmaps.
- Line weights and corner radii follow one system (often derived from a real unit: 18 mm module, 1 km grid).
- Static frame must be complete; motion only reveals or updates.
