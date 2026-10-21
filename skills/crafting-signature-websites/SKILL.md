---
name: crafting-signature-websites
description: Use first, before design-taste-frontend, impeccable or animate (it coordinates them), when building or redesigning a website, landing page or 3D/WebGL/three.js experience that must look distinctive and award-level instead of generic or AI-generated ("AI slop", template look, "sieht nach KI aus", "geile Website", "3D Website", "nicht erfrischend"); when deciding on animation, scroll effects, motion graphics, zoom/slide or page transitions, 2D/3D visuals or effects; when studying professional reference sites for trades (Handwerk), SaaS or coaching; also when demo sites for several industries must each look made for their own content.
---

# Crafting Signature Websites

**Slop is unmade decisions.** A model, theme or UI kit fills every free choice with the statistical
default, and banning known tells only moves it to the next default. So this skill does not hand you a
style. It makes every decision come from the subject, then proves quality with measurements and a
scored look. Done = both criteria in `references/criteria.md` pass. Read that file first.

**Toolchain.** This skill leads; it calls `design-taste-frontend` (subject inventory, idea, browser
inspector, open-collection pictures), Emil Kowalski's `animate` / `review-animations` (component motion),
`impeccable` (audit, critique, polish) and the Figma MCP (client design files) at fixed steps.
Who does what and who wins each conflict: `references/toolchain.md`. Read it before step 1.

Builds on two skills worth reading once: Anthropic's `frontend-design` (ground design in the subject,
the five second-order clusters) and `avoid-ai-design` (tell catalogue + scanner, vendored in
`third_party/`). **REQUIRED SUB-SKILL:** `web-motion-forensics` for `capture.mjs` / `gate.mjs`.

## The loop

```dot
digraph loop {
  "Dossier + artifact" -> "BRIEF.md (derivation table)" -> "Build: HTML → CSS → motion/3D" -> "Scan + capture + gate";
  "Scan + capture + gate" -> "LOOK protocol + score" -> "A and B all pass, score ≥ 8?" [shape=diamond];
  "A and B all pass, score ≥ 8?" -> "Done" [label="yes"];
  "A and B all pass, score ≥ 8?" -> "Fix the weakest item" [label="no"];
  "Fix the weakest item" -> "Scan + capture + gate";
}
```

## 1. Dossier: content before pixels

Write down what the business really does, for whom, where, at what price, in the words its customers
use. No invented proof: no ratings, testimonials, client logos, user counts. A demo labels its facts as
demo in the footer. Missing facts become honest, specific copy ("Festpreis nach Besichtigung"), not filler.

## 1b. Consult the vault

Open `references/vault/INDEX.md`, then the sector note (handwerk / saas / coaching) and 2–3 site
notes it links. They show what professionals in the sector lead with, what the sector default
looks like, and where distinctive decisions come from. Take principles, never looks. For a new
sector or reference, follow `vault/method/reading-a-site.md` and add notes.

## 2. Find the artifact

Answer: what is this world made of (materials, tools, places)? What does it already print (labels,
forms, maps, signage, norms)? What idiom do people use for it? What would a competitor's page do?
Then write **three** concept sentences of the form *"The page is a ___; scrolling/clicking ___."* and
keep the one that fails the swap test hardest for any other business.

## 3. BRIEF.md (before any code)

```markdown
Concept: The page is …; scrolling …   ← one hard idea
| Decision | Choice | Derived from (in the subject) | Not the default because |
| Palette (4–6 hex, roles) | … | material/norm/place colours | … |
| Type (1–2 faces, roles) | … | what the world prints | … |
| Layout silhouette | … | structure of the artifact | … |
| Shape language / radius | … | … | … |
| Motion grammar | … | how the thing moves in reality | … |
| 3D / signature | … | why it must be spatial | … |
| Copy voice (Sie/du, register) | … | audience | … |
Storyboard: section → what it says → what the artifact does there (desktop / 390 px)
Budgets: transfer ≤ 3 MB, LCP ≤ 2.5 s, CLS ≤ 0.1, p95 frame ≤ 33 ms; fallbacks: no-JS, no-WebGL, reduced motion
```
Then check each row against the tell catalogue (`third_party/avoid-ai-design/ai-tells-catalog.md`,
SD section included). A row you would have written for any similar page gets redone.

## 4. Does it need 3D?

| Use 3D when the subject … | Use 2D/CSS when … |
|---|---|
| is a physical object, space, material or terrain | the subject is people, words, services without a body |
| has a process that happens in space or time (routes, assembly, flow) | 3D would only be a floating decorative shape |
| benefits from being turned, opened, taken apart | the audience is on old phones and speed is the product |

3D must be the story or the navigation. Any motion (3D, 2D, scroll, zoom/slide, motion graphics,
effects) starts at `vault/techniques/choosing-motion.md`: name the subject's verb, then pick the
form. Build recipes: `references/3d-recipes.md`; tropes to avoid: `vault/anti-patterns/motion-tropes.md`.

## 5. Build order

HTML first, readable and complete without JS. Then CSS tokens straight from the brief. Then motion and
3D as enhancement on top: one orchestrated moment beats a fade-up on every section; motion answers
scroll/click and shows what changed. Self-host fonts and libraries when the target has a strict CSP.

## 6. Verify (all must pass)

```bash
node <skill>/scripts/slop-scan.mjs site/                          # my tells: German copy, fake proof, motion
node <skill>/third_party/avoid-ai-design/detect.mjs site/          # catalogue tells; exit 2 on P0/P1
node <wmf>/scripts/serve.mjs site --port 5173 --csp "default-src 'self'"
node <wmf>/scripts/capture.mjs http://127.0.0.1:5173/ --out runs/x --headed
node <wmf>/scripts/gate.mjs runs/x/report.json --budget-mb 3
node <skill>/scripts/silhouette.mjs http://127.0.0.1:5173/ [more sites] --out sheet.png   # A3/A4/A6
node <taste>/scripts/lint.mjs site/ && node <taste>/scripts/inspect.mjs http://127.0.0.1:5173/ --allow <documented>
```
Then `review-animations` on motion code, `/impeccable audit` and `/impeccable critique`; finish with
`/impeccable polish`. `<taste>` = the installed design-taste-frontend skill.
`<wmf>` = the installed web-motion-forensics skill. A scanner hit the brief really wants gets
`slop-ok: ID (reason)` / `avoid-ai-design-ignore: ID` with the reason; never silence without one.
Known false positive: `detect.mjs` K7 checks each HTML file without its linked stylesheet; if
`slop-scan.mjs` (which checks across files) reports no K4, mark K7 with the reason.
Then run the LOOK protocol from `references/criteria.md` on the sheet, `runs/x/shots` and `runs/x/mobile`;
also load the page once with JS off and once with reduced motion and look at it,
write the weighted score with one sentence of evidence per sub-score, fix the weakest item, repeat.

## Common mistakes

| Mistake | Instead |
|---|---|
| Choosing a "look" (editorial, brutalist, dark luxe) and fitting content into it | Find the artifact first; the look falls out of it |
| Swapping purple for cream + terracotta, Inter for Space Grotesk / Instrument Serif | Take colours from the subject's real materials or norms; pick type for what the world prints |
| Hero left + stat cards right; centered hero + 3 cards; bento | Lead with the artifact itself, full bleed |
| Big numbers with invented sources (ratings, years, km saved) | Only facts you have; computed numbers say what they were computed from |
| 3D blob/particles behind a normal page | 3D is the thing the business works on, and it reacts to the content |
| Same fade-up on every section, count-ups, cursor blob, default smooth scroll | One choreographed moment tied to the concept |
| Copy that tells a different story than the scene/simulation shows | Run the simulation, read its output, then write the copy from it |
| Calling it done after a clean scan | A clean scan is necessary, not sufficient: run capture, gate, LOOK, score |
| Several sites for different industries sharing type, palette or silhouette | Each comes from its own artifact; compare the set side by side |
