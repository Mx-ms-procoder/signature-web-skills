---
type: technique
tags: [motion, ui, easing, duration, hover, focus]
related: ["[[choosing-motion]]", "[[performance-a11y]]"]
---

# Micro-interactions, durations, easing

Component-level motion follows Emil Kowalski's `animate` skill (installed with this toolchain,
see `../../toolchain.md`). Use its tables; do not invent values. The short form:

1. **Gate by frequency.** 100+ times a day or keyboard-triggered: no animation. Tens a day:
   near-imperceptible or nothing. Occasional (modal, drawer, toast): standard. Rare/first-time:
   the only place for delight.
2. **Name the purpose:** feedback, spatial consistency, state indication, preventing a jarring
   change, explanation, delight (rare tier only). No purpose → no animation.
3. **Cheapest tool:** CSS transition → `@starting-style` → CSS animation → WAAPI → Motion.
4. **Properties:** `transform` and `opacity` (`clip-path` allowed); never `scale(0)`, start at 0.95 +
   opacity; popovers scale from their trigger.
5. **Easing:** enter/exit `ease-out`, on-screen movement `ease-in-out`, hover `ease`, constant `linear`;
   **never `ease-in` on UI**, also not for exits.
   `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` · `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)` ·
   `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`.
6. **Durations:** press 100–160 ms, tooltip 125–200 ms, dropdown 150–250 ms, modal/drawer 200–500 ms;
   UI stays under 300 ms.
7. **Interruptible:** transitions (not keyframes) for anything triggered rapidly; springs for gestures.
8. **Gating:** hover motion inside `@media (hover: hover) and (pointer: fine)`; reduced motion keeps
   opacity/colour and drops movement.

Material-specific feel still matters: a breaker snaps (short, near-linear press), paper slides
(ease-out), a map glides (half-life damping for scroll/pointer-follow, see `../../3d-recipes.md`).

## Rules that stay from this vault
- Visible `:focus-visible` style designed with the same care as hover; never remove outlines.
- Hover is a bonus: everything must work on touch and keyboard.
- Buttons say what happens ("Testzugang anfragen", "Notdienst anrufen"), no arrow glyph stapled on.
- Review motion code with `review-animations` before shipping.
