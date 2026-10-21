---
type: method
tags: [analysis, research, reference]
related: ["[[INDEX]]", "[[choosing-motion]]"]
---

# Reading a reference site (and adding it to the vault)

Goal: extract **why** a professional site works for its subject, as principles that transfer,
and separate them from what is theirs (look, assets, copy) and must not be copied.

## 1. Measure (never guess what a tool can read)

```bash
node <wmf>/scripts/capture.mjs <url> --out research/runs/<slug> --channel chrome --no-video --skip hover --max-steps 8
node <skill>/scripts/vault-site.mjs research/runs/<slug>/report.json --category <cat> --slug <slug>   # writes the measured skeleton
```
`report.json` gives: heading outline, landmarks, faces and type scale, text/background colours,
libraries (three, gsap, lenis …), CSS features (scroll-timeline, view-transition, clip-path, blend),
media counts, motion findings, vitals, transfer, axe violations, reduced-motion verdict.

## 2. Look (contact sheet of `shots/step-*.jpg` + `mobile/m-*.jpg`)

Answer in one line each, labelled `INFERRED`:
1. **Artifact:** what thing from the subject's world leads the page (product, material, person, document, place)?
2. **Concept sentence:** "The page is a ___; scrolling ___." If none exists, say so: that is also data.
3. **Silhouette:** first screen as blocks (e.g. full-bleed photo + small type bottom-left).
4. **Type voice:** what the face says and where it plausibly comes from.
5. **Palette logic:** where the colours come from (material, brand history, product UI, none).
6. **Motion grammar:** which verb the motion shows (see [[choosing-motion]]) or "decorative".
7. **Trust devices:** what proves competence (real projects, numbers with source, certifications, faces, process).
8. **Conversion path:** the one action the page wants, and how often it is offered.

## 3. Judge

- **Transferable principles** (as rules, never as looks): "lead with the material at macro scale",
  "show the process as stages", "price anchors early".
- **Theirs, do not copy:** layouts, signature motions, illustrations, copy, brand colours.
- **Default/slop present?** Pros use templates too; note it so the vault does not canonise it.

## 4. File it

`sites/<slug>.md` with frontmatter `type: site, category, url, captured`, then sections
Measured · Read · Principles · Theirs · Defaults. Link it from the category note.
Evidence labels: `CONFIRMED` (runtime), `MEASURED` (numbers), `INFERRED` (judgement).
