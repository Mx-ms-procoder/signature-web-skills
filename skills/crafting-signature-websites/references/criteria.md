# The two acceptance criteria

A site is done when it passes **both**. Each item names how it is checked: `SCAN` (slop-scan.mjs),
`GATE` (web-motion-forensics capture.mjs + gate.mjs), `LOOK` (screenshot protocol below), `READ` (copy review).

## Criterion A: does not look AI-made

Research consensus (sources at the bottom): slop is not a style but **unmade decisions**. Every choice
left at the statistical default (model, UI kit, template) adds up to a page that could belong to anyone.
Banning the known tells only moves the model to the next default (Inter → Space Grotesk / Instrument Serif;
purple gradient → cream + terracotta, near-black + acid green). So A is defined by *derivation*, and the tell
list is only a backstop.

| # | Requirement | Check |
|---|---|---|
| A1 | Zero P0/P1 tells (first- and second-order defaults, see slop-catalog.md) unless the derivation table justifies the exact one | SCAN + LOOK |
| A2 | **Derivation:** type, palette, layout, shape language, motion and 3D each trace to something in the subject itself (its material, objects, norms, idioms, workflow). Written in the brief before building | READ brief |
| A3 | **Swap test:** replace the business name and copy with a competitor from another trade. If the page still works unchanged, it fails | LOOK |
| A4 | **Silhouette test:** grey-scale, blurred thumbnail of the first two screens. It must not read as hero-left/stat-cards-right, centered-hero + 3 cards, or bento | LOOK |
| A5 | Copy is specific: facts, numbers with a source, the trade's own vocabulary; no stock adjectives, no "not just X, it's Y", no everything-in-threes. No invented proof (testimonials, ratings, logos, user counts); demo facts are labelled as demo | SCAN + READ |
| A6 | Within a set of sites, no two share a typeface, palette family, layout silhouette or motion grammar | LOOK |

## Criterion B: it is good (award-level craft, Awwwards weighting)

Awwwards scores Design 40 %, Usability 30 %, Creativity 20 %, Content 10 %. A juror's common failure list:
jank, desktop-only thinking, effects without a concept, placeholders, ignored accessibility, slow first load.
Visual appeal is judged in ~50 ms and colours later judgments of usability and credibility (Lindgaard 2006,
aesthetic-usability effect), so the first screen carries disproportionate weight.

| # | Requirement | Check |
|---|---|---|
| B1 Design | One idea carried through every section; a typographic scale with clear hierarchy at 1440 and 390 px; deliberate grid and negative space; colour with restraint and roles; nothing cramped, clipped or overlapping | LOOK |
| B2 Usability | 0 GATE FAIL: no console errors, CLS ≤ 0.1, LCP ≤ 2.5 s, scroll p95 ≤ 33 ms (target 16.7), no horizontal overflow at 390 px, axe 0 serious/critical, reduced-motion path, visible focus; content readable without JS; WebGL failure leaves a designed fallback | GATE + SCAN |
| B3 Creativity | One hard idea that could not move to another brand. 3D/motion is the story or the navigation, never decoration. No tropes (cursor blob, default smooth scroll, floating boilerplate planes, same fade-up everywhere, count-up stats) | LOOK + SCAN |
| B4 Content | Real-feeling, specific copy; imagery is made for the subject (rendered, drawn, photographed), no placeholders or stock-grade filler | READ + LOOK |
| B5 Score | Weighted self-score ≥ 8.0 / 10 with each sub-score ≥ 7, written with one sentence of evidence each. A score without evidence counts as 0 | LOOK |

## Screenshot protocol (LOOK)

Use the capture contact sheet (desktop steps + mobile shots). For each site write down:
1. **5-second read:** what does this business do, for whom, and what do I do next?
2. **Silhouette** (A4) and **swap** (A3) verdicts.
3. **Squint:** one focal point per screen? Is text ever over busy imagery?
4. **Mobile:** does the idea survive at 390 px or does it collapse into a generic stack?
5. **Set comparison** (A6) when building several sites.
6. The weighted score (B5).

## Sources
- avoid-ai-design catalogue (first- and second-order tells, silhouette test): https://github.com/funboy322/avoid-ai-design
- "Is your website AI slop?" (unmade decisions, shifting defaults, ship checklist): https://dev.to/laurilllll/is-your-website-ai-slop-how-to-tell-and-how-to-fix-it-1fn5
- Anthropic cookbook, prompting for frontend aesthetics (distributional convergence, Space Grotesk drift): https://platform.claude.com/cookbook/coding-prompting-for-frontend-aesthetics
- Awwwards criteria and low-score reasons: https://www.hontran.dev/blog/awwwards-judging-criteria
- Three.js award sites (one hard idea, scroll as storytelling, performance as craft): https://www.utsubo.com/blog/best-threejs-websites-2026
- Core Web Vitals thresholds (LCP 2.5 s, INP 200 ms, CLS 0.1): https://web.dev/articles/vitals
- Lindgaard et al. 2006, 50 ms visual-appeal judgments: https://www.nature.com/news/2006/060109/full/news060109-13.html
