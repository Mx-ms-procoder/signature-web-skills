# SPEC.md template

Copy, fill, delete nothing (write "n/a" with a reason). Every row in the evidence column uses
CONFIRMED / MEASURED / INFERRED / UNKNOWN and points to a file or report section.

```markdown
# <Project> – Motion & Experience Spec
Reference(s): <url> (run: runs/ref-a, captured <date>) · Target: <project/stack/constraints>

## 1. Intent
- Concept (one sentence):
- Audience + what they must feel / do:
- Design principles (5–8, transferable rules from the decode sheet):

## 2. Constraints of the target
- Hosting / build step / framework:
- CSP / third-party policy (self-hosted libs? inline scripts allowed?):
- Browser support + devices:
- Performance budget: transfer ≤ __ MB, JS ≤ __ kB gz, LCP ≤ __ s, scroll p95 ≤ 33 ms on mid-range laptop
- Accessibility: WCAG 2.2 AA, reduced-motion behaviour, keyboard paths

## 3. Stack decision
| Need | Choice | Why (vs alternatives) | Evidence from reference |
|---|---|---|---|
| Smooth scroll | | | |
| Scroll-linked animation | | | |
| Text splitting | | | |
| 3D / WebGL | | | |
| Page transitions | | | |

## 4. Motion tokens
| Token | Value | Evidence |
|---|---|---|
| --ease-out (entrances) | cubic-bezier(...) | |
| --ease-in-out (scrubbed / transforms) | | |
| --dur-micro (hover, UI) | | |
| --dur-reveal | | |
| --dur-hero | | |
| stagger (chars / words / items) | | |
| reveal distance | | |
| reveal trigger (viewport %) | | |
| smooth scroll (lerp / duration) | | |
| cursor follower lerp | | |

## 5. Section storyboard
| # | Section | Beat (dramaturgy) | Layout | Motion (enter / while scrolling / exit) | Interaction | Recipe | Mobile | Reduced motion | Evidence |
|---|---|---|---|---|---|---|---|---|---|

## 6. 3D / WebGL scene (if any)
- Scene contents, materials, lighting, post-processing:
- Inputs (mouse, scroll, time) and their smoothing:
- Budgets: draw calls, triangles, textures, DPR clamp:
- Lifecycle: pause offscreen / hidden tab, dispose on navigation:
- Fallback: no WebGL / reduced motion / low power:

## 7. Visual system
Typography scale, colour roles (bg/text/accent/state), grid & spacing, imagery/material language.

## 8. Quality gates
Commands, thresholds (see quality-gates.md), manual checks (keyboard walk, screen reader smoke test,
real-device scroll).

## 9. Open questions / UNKNOWNs
| Unknown | Why it matters | How to resolve |
|---|---|---|

## 10. Originality check
What we deliberately do differently from the reference (composition, palette, content, signature moment).
```
