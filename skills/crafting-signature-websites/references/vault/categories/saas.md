---
type: sector
sector: saas
tags: [saas, software, product]
related: ["[[INDEX]]", "[[handwerk]]", "[[coaching]]", "[[choosing-motion]]"]
---

# SaaS / software products

Sites read: [[linear]] · [[stripe]] · [[raycast]] · [[attio]] · [[pitch]] · [[plancraft]]
(German trade software, the direct domain reference for field-service tools). Jobber blocked the
capture with bot protection and is not included.

## The central finding: the pros invented today's SaaS default

The look AI pages reproduce comes from these sites: near-black + Inter + two-tone headline
([[linear]]), multicolour gradient mesh + indigo/purple ([[stripe]], [[pitch]]), near-black + one
red signal ([[raycast]]), centred hero + pill + logo grid + window dots ([[attio]]). On the
originals these were decisions tied to a brand; copied, they are the default. **So never take the
look from a SaaS reference. Take the arguments.**

## What the professionals lead with (the transferable part)

1. **The product with specific, believable data** as the hero: real issue titles and agent logs
   ([[linear]]), company rows with scores ([[attio]]), clipboard history with real hex values
   ([[raycast]]), a Plantafel with real jobs ([[plancraft]]).
2. **The product's input or medium as the interface of the page:** a prompt box you can type into
   with real outputs behind it ([[pitch]]); keycaps as the visual system of a keyboard tool ([[raycast]]).
3. **Live or computed numbers from real operations:** share of global GDP processed, updating
   ([[stripe]]); "99.8 % crash-free" ([[raycast]]).
4. **Proof of momentum:** changelog ([[linear]]), weekly releases ([[attio]]).
5. **Two buyer paths side by side:** self-serve start + sales contact ([[stripe]], [[attio]], [[plancraft]]).
6. **Domain language over SaaS language:** [[plancraft]] names features as trade objects
   (Plantafel, Nachkalkulation) and designs for the context of use (voice input with dirty hands).

## Structure seen

Announcement bar → hero (headline + product) → logo row → 3–6 feature chapters each with a
product fragment → proof (numbers, testimonials, changelog) → pricing/plans → FAQ → closing CTA.
The order itself is the template; the strong pages make one part carry an idea (Stripe's live
number, Pitch's prompt, Linear's changelog).

## Measured (local run, October 2026)

| Site | Faces | Libraries | Motion found | MB | LCP ms | scroll p95 ms | axe serious+ |
|---|---|---|---|---|---|---|---|
| [[linear]] | Inter Variable, Berkeley Mono | — (161 CSS scroll-timeline rules) | — | 2.9 | 2252 | 27.7 | 3 |
| [[stripe]] | Söhne | three.js | — | 2.8 | 604 | 7.3 | 1 |
| [[raycast]] | Inter, Geist Mono, JetBrains Mono | three.js | — | 2.3 | 784 | 34.7 | 4 |
| [[attio]] | Inter, JetBrains Mono | — | pin 7, transition 2 | 5.0 | 4848 | 118.1 | 2 |
| [[pitch]] | Mark Pro, Eina, Space Mono | Framer | — | 3.2 | 788 | 7.1 | 4 |
| [[plancraft]] | Kanit, Roboto | GSAP (ScrollTrigger, SplitText, Flip), Lottie, Webflow | transition 1 | 5.1 | 412 | 7.1 | 2 |

Readings: SaaS pages stay at 2–5 MB; motion is mostly product micro-animation and native CSS
scroll timelines, not scroll spectacle; heavy client JS ([[attio]]: TBT ≈ 3.5 s) hurts more than
any visual effect helps; every site has serious accessibility violations, mostly low-contrast grey text.

## Where distinctive decisions come from in this sector

- **The job the software does in the customer's world**, not the software: the day of a
  dispatcher, the route, the invoice, the meeting. (The Taktplan demo uses a dispatcher's day on a map.)
- **The product's real inputs and outputs** as page material: prompts and slides, jobs and routes,
  transactions and payouts.
- **The audience's native language:** CLI lines for developers, trade objects for craftspeople,
  numbers with units for finance.
- **Computed proof:** numbers the page can calculate and explain (km saved in an example day,
  minutes saved per invoice) instead of claimed percentages.

## Avoid
Near-black + Inter + two-tone headings; gradient mesh or purple; centred hero with pill and two
buttons; logo grid of companies that are not customers; fake window dots; three icon columns;
"Kostenlos testen"/"Get started"; emoji in headings; unlabelled stats.
