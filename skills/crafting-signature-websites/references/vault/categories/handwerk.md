---
type: sector
sector: handwerk
tags: [handwerk, trades, craft, construction]
related: ["[[INDEX]]", "[[saas]]", "[[coaching]]", "[[choosing-motion]]"]
---

# Handwerk / trades / craft

Sites read: [[offerman]] (woodshop, US) · [[schotten-hansen]] (wood surfaces manufactory, DE) ·
[[holzrausch]] (interior studio + workshops, Munich) · [[haven]] (builder, Melbourne, Awwwards HM 2026) ·
[[proechel]] (facade construction, DE) · [[carmowood]] (treated timber, PT, Awwwards HM 2026) ·
[[blumer-lehmann]] (timber construction group, CH).

## What the professionals lead with

1. **The material and the work, photographed for real.** Workshop floors, end grain in macro,
   a facade filling the screen, builders on site with a tablet. Not one site uses stock photos of
   handshakes or helmets. ([[offerman]], [[schotten-hansen]], [[haven]], [[proechel]])
2. **References as evidence, in the trade's terms.** Named projects with location and scope;
   [[proechel]] gives each reference a spec sheet and outlines on the photo the part it built.
3. **The people.** Makers at machines ([[offerman]]), founders on site ([[haven]]), the team and
   a hiring post in the feed ([[holzrausch]]). A craft business is its team.
4. **Press and recognition as articles**, not logo walls ([[holzrausch]]: AD100 as a cover).

## Structure seen (order of sections)

Material/work hero → projects/references → manufactory/process → company/team (+ jobs) → contact.
Services lists are short or absent on the premium sites; they let projects imply the services.
For a small local trade the order shifts: phone/emergency first, service area, prices or price logic.

## Style logic

| Axis | What the good ones do | Example |
|---|---|---|
| Type | from the trade's signage/documents or deliberately neutral so the material speaks | slab like workshop signs ([[offerman]]); drawing title-block nav ([[holzrausch]]) |
| Colour | UI near-neutral; one accent taken from a material in the photos | brass of fittings ([[schotten-hansen]]) |
| Layout | asymmetric gallery rhythm or a single product filling the screen | [[holzrausch]], [[proechel]] |
| Motion | little; the strongest pages have almost none | [[offerman]] none; [[holzrausch]] layout rhythm only |

## Measured (local run, October 2026)

| Site | Faces | Libraries | Motion found | MB | LCP ms | scroll p95 ms | axe serious+ |
|---|---|---|---|---|---|---|---|
| [[offerman]] | IBM Plex Sans, unit-slab | — | — | 3.7 | 1196 | 7.3 | 2 |
| [[schotten-hansen]] | Circular | — | parallax 4, transition 13, pin 1 | 23.5 | 584 | 14.7 | 2 |
| [[holzrausch]] | ABC Arizona Text, ABC Repro | GSAP | — | 16.4 | 1160 | 20.9 | 1 |
| [[haven]] | Suisse | Lenis | transition 28, parallax 17, pin 19 | 25.3 | 4500 | 34.6 | 1 |
| [[proechel]] | Sora, Roboto | GSAP ScrollTrigger, Observer | pin 2, transition 7 | 11.5 | 1052 | 7.0 | 2 |
| [[carmowood]] | Playfair Display | — | transition 8 | 3.2 | 1064 | 7.1 | 1 |
| [[blumer-lehmann]] | Grotesk | Lottie | transition 1 | 109.5 | 1780 | 13.8 | 2 |

Readings: photo/video weight is the sector's performance problem (3–25 MB, and 109.5 MB at
[[blumer-lehmann]] where four MP4 trailers load eagerly); more motion did not
mean more quality ([[haven]] has the most motion and the worst LCP and scroll); every site has
serious accessibility violations, usually contrast and unnamed links.

## The sector default (avoid it)

- Dark luxury photo with centred white headline over an overlay ([[schotten-hansen]]).
- "Starke Zahlen" glass stat cards, tracked uppercase eyebrows with icons ([[proechel]]).
- "Word – growing image – word" scroll reveal, Lenis everywhere, "Let's Talk" pill ([[haven]]).
- Uniform product grids without hierarchy ([[offerman]]).
- Full-screen logo preloaders that hold the content hostage ([[carmowood]]).
- Autoplay brand trailers loaded on first view ([[blumer-lehmann]]: 101.5 MB of video).
- For small trades (from the earlier baseline): yellow-black "Elektriker" palette, emoji icons,
  invented ratings, three service cards.

## Where distinctive decisions come from in this sector

- **Documents of the trade:** Stromkreisverzeichnis, Aufmaß, Prüfprotokoll, Schnittplan,
  title block of a drawing, delivery note, Regieschein.
- **Norms and materials:** RAL colours, VDE wire colours, wood species, stone, plaster, metals;
  the 18 mm DIN module, grid of a facade.
- **Tools and gestures:** marking, measuring, cutting, switching; the verbs for motion
  ([[choosing-motion]]: open, assemble, inspect, zoom into detail).
- **Place:** the service area as a map with drive times; the workshop address.
- **Proof:** your share of a project marked on the photo, spec sheets, before/after, the team.

## Budgets for this sector
Phone users on site: LCP ≤ 2.5 s on mobile, ≤ 3 MB on the first view (lazy-load galleries,
AVIF/WebP with `srcset`), phone number and emergency action reachable with one thumb.
Video: `preload="none"` + poster, ≤ 2–4 MB per loop (AV1/H.265 + H.264 fallback), never more
than one autoplay loop, and none on `prefers-reduced-motion` or `saveData`.
