---
type: technique
tags: [typography, kinetic-type, split-text]
related: ["[[choosing-motion]]", "[[micro-interactions]]", "[[motion-tropes]]"]
---

# Typography as the signature (static and moving)

For people-centred businesses (coaching, consulting, many trades) type is often the strongest
and cheapest signature. Choose the face from what the world prints (engraved labels → condensed
DIN-like; timetables → wide grotesque with tabular figures; letters/books → a text serif with
optical sizes), then let size, width and spacing do the work.

| Technique | Fits | Avoid |
|---|---|---|
| **Scale contrast** (one huge element, quiet rest) | there is one fact worth shouting (a time, a price, a promise) | shouting three things |
| **Variable axes** (`font-stretch`, `opsz`, `wght`) changing with state | width = time/pressure, weight = load; real meaning | wobbling headlines on hover |
| **Line-by-line reveal** (split by line, not letter) | a single, short, important sentence on load | every heading; letter-by-letter typing |
| **Live numbers** (tabular figures) | values the page computes | count-ups of invented stats |
| **Marquee / ticker** | live, real items (departures, open slots) | slogans running sideways |

Implementation: split text only for the one moment (GSAP SplitText is free; or wrap lines
server-side); keep the original text in the DOM for screen readers (`aria-label` on the
container, split spans `aria-hidden`). Never animate `font-size` per frame; animate transform.
