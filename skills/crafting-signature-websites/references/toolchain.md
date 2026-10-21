# Toolchain: which skill does what, and who wins a conflict

`crafting-signature-websites` leads the loop (criteria, brief, vault, verification). The other
skills are called at fixed steps. Each one is good at one thing; none of them sets the direction alone.

| Step | Lead | Called for | Tool / command |
|---|---|---|---|
| 1 Dossier | this skill | subject **inventory** (8–12 things only this client has) and the **argument** (one claim + proof per section, delete sections without a claim) | `design-taste-frontend` steps 1–2, `references/copy.md` |
| 1b Evidence | vault | sector note, lessons, 2–3 site notes | `references/vault/` |
| 1c Existing design | Figma | brand variables, frames, components of a real client file | Figma MCP: `get_variable_defs`, `get_design_context`, `get_screenshot`, `get_code_connect_map` |
| 2 Artifact / idea | this skill | idea sentence + **competitor test**; **one live thing** (something the visitor can do, made from the idea) | `design-taste-frontend` step 4 |
| 3 Brief | this skill | composition vocabulary only, when the subject does not dictate the layout | `node <taste>/scripts/draw.mjs … --keep palette,type --options 3` |
| 4 Build | this skill | open-collection pictures with credits when the client has none | `node <taste>/scripts/assets.mjs "<inventory item>"` |
| 5 Motion | vault `choosing-motion` | page-level signature move (3D, scroll, zoom/slide) | `references/3d-recipes.md` |
| 5b Motion | `animate` (Emil Kowalski) | every component-level animation: frequency gate, purpose, tool, properties, curve, duration | `animate` skill + its RECIPES.md |
| 6 Verify | this skill | static scans | `slop-scan.mjs`, `avoid-ai-design detect.mjs`, `node <taste>/scripts/lint.mjs` |
| 6b Verify | web-motion-forensics | measured gate | `capture.mjs` + `gate.mjs` |
| 6c Verify | `design-taste-frontend` | frame, headline lines, margins, contrast at 1440/768/390 | `node <taste>/scripts/inspect.mjs <url> --allow <documented rules>` |
| 6d Verify | `review-animations` | motion code review (block/approve) | `review-animations` skill |
| 6e Verify | `impeccable` | technical audit and heuristic critique | `/impeccable audit`, `/impeccable critique` |
| 7 Look + score | this skill | criteria A/B, weighted score | `references/criteria.md`, `silhouette.mjs`, `contact.mjs` |
| 8 Finish | `impeccable` | final pass, edge cases | `/impeccable polish`, `/impeccable harden` |

## Conflict decisions (and why)

1. **Direction comes from the subject, not from a library.** Taste deals researched directions;
   use its draw only for composition, with `--keep palette,type` once BRIEF.md has derived them.
   If a dealt palette fights the subject's own colours, the subject wins (Taste says the same).
   Taste's preset variants (soft, minimalist, brutalist) are not used: they are style menus.
2. **No motion quota.** Taste's step 9 asks for ≥ 8 moving elements and staggered entrances in
   every section. The vault's evidence says the opposite (lessons #3: the heaviest-motion sites
   were the slowest; same fade-up everywhere is the top generated-page tell). Motion follows
   `choosing-motion`; run Taste's inspector with `--allow still-page` and state the reason.
3. **Component motion values come from Emil Kowalski's tables**, not from Material or invented
   curves: `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`, no `ease-in` on UI (also not on exits),
   UI under 300 ms, transform/opacity only, `@media (hover: hover) and (pointer: fine)` for hover,
   reduced motion = gentler, not zero. Page-level scroll scrubbing keeps the half-life damping
   from `3d-recipes.md`.
4. **Lines, numbers and labels that belong to the subject's own documents stay** (a circuit
   directory form, a dispatcher's ruled pad, a real table, an ordered process). Mark them with
   `/* taste-skill-ignore: <reason> */` (Taste) or `slop-ok: ID (reason)` (slop-scan). Without such
   a reason, Taste's stricter house rules win: no hairlines, eyebrows, index numbers, mono labels,
   gradients, shadows at rest, glass.
5. **Adopted from Taste as hard rules:** headlines ≤ 2 lines at every width; one primary action
   on the first screen; a heading on every section; equal outer margins; running text in full ink;
   `svh` instead of `vh` for full-height blocks.
6. **Canvas blindness:** Taste's inspector cannot see WebGL/canvas content. When the main visual
   is a canvas, `few-pictures`, `still-page`, `off-centre`, `empty-screens`, `no-footage` (and
   `covered-text`/`pinned-over-picture` for a deliberately pinned canvas) may be allowed, each
   with one sentence of reason in the report. Everything else must pass.
7. **Picture floor:** Taste's "≥ 4 real pictures" applies when honest pictures exist or can be
   found (open collections, the client's own). A page whose picture *is* a rendered object, map or
   drawn idiom may defend fewer, in one sentence.
8. **Figma:** a client file with brand variables is a brief and wins over taste (impeccable: "the
   brief wins"). A generic UI kit or template file is a default to escape, not a brief.
9. **Impeccable** is used for evaluation and refinement (audit, critique, polish, harden, adapt,
   clarify, optimize). Its new-work direction flow is not used for new pages; this skill's brief is.
10. **Proof is never invented** (all four skills agree): no customers, quotes, ratings, logos or
    statistics without a source.
