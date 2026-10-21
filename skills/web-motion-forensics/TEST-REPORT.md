# Testbericht: web-motion-forensics

Stand 2026-10-20. Testumgebung: Windows 11, Node 24.16, Playwright 1.64 mit installiertem Google Chrome 155
(headless, ANGLE/Direct3D 11 auf Intel UHD Graphics, Display-Takt 144 Hz). Labor: `~/motion-forensics-lab/`
(Läufe in `runs/`, Prototypen in `prototypes/`). Die produktive Website wurde nicht verändert.

Alles unten wurde tatsächlich ausgeführt; Zahlen stammen aus den jeweiligen `report.json`-Dateien bzw.
Konsolenausgaben. Nicht Getestetes ist ausdrücklich als solches markiert.

## 1. Ausgangslage: bestehender Skill `reverse-engineer-anything` (REA)

REA 6.7.0 (CLI via `npx`, in Claude Code nicht als MCP registriert) wurde auf lusion.co ausgeführt
(`capture-browser-scenario`, `export-web-scripts`, Schema über MCP `tools/list`). Ergebnis:

- **Stärken (bestätigt):** reproduzierbare, gehashte Evidence, Screenshots/DOM/Netzwerk je Schritt,
  Skript-Export und statische JS-Analyse.
- **Lücken (bestätigt):** keine Scroll-/Wheel-/Hover-Aktionen, Default `reduced_motion: "reduce"`, keine
  Zeitreihen/Video, keine Erkennung von Animations-/3D-Bibliotheken, keine WebGL-, Performance-, Design-
  oder Spezifikationsebene. Details: `docs/01-baseline-rea.md` im Labor.

Konsequenz: REA bleibt optionale Beweisschicht für Bundle-Fragen (`references/fingerprints.md`); der neue
Skill deckt Motion, WebGL, Performance, Design und Spezifikation selbst ab und setzt REA nicht voraus.

## 2. Messgenauigkeit (Fixture mit bekannter Wahrheit)

`node scripts/selftest.mjs` startet eine Testseite mit bekannten Parametern und prüft die Messung.
Letzter Lauf: **12/12 bestanden.**

| Prüfung | Sollwert | Gemessen |
|---|---|---|
| Smooth-Scroll lerp pro Frame | 0.100 | 0.099 |
| Parallax-Faktor | 0.50 | 0.50 ± 0.06 (bestanden) |
| Sticky-Pin, Mechanismus | CSS sticky, 1 vh | CSS sticky (CONFIRMED), 0.99 vh |
| Reveal-Dauer | 1000 ms | 928–1004 ms (Opacity-Ende flacher), translateY 997–1004 ms |
| Easing | expo.out | expo.out, RMSE 0.004–0.012 |
| Stagger | 80 ms | 76–77 ms |
| CSS-Easing-Token, Hover-Scale, 0×0-Cursor, kein Fehl-Pin im fixen Header, Reduced Motion, kein Overflow | – | alle erkannt |

Kalibrierung der Lenis-Umrechnung (`experiments/lenis-cal.mjs`): Lenis `lerp` 0.1 → gemessene Halbwertszeit
116–118 ms (Formel 115 ms); `lerp` 0.17 → 69 ms (Formel 68 ms). Daraus die im Skill dokumentierte Regel
`lerp = ln 2 / (60 · Halbwertszeit[s])`.

## 3. Gesamtworkflow auf Referenz A (lusion.co: three.js/WebGL, virtueller Scroll)

- Capture: 10 Pässe ohne Fehler (3 vollständige Läufe). Ergebnis u. a.: three.js r158, 78 eigene Shader
  (darunter Matcap-Material mit analytischer Nachbar-AO und eine Cursor-Fluid-Simulation, durch Lesen der
  Shader-Quellen bestätigt), Halbwertszeit des Scrolls 58–63 ms (3 Läufe), Wort-Reveals 1000 ms expo.out,
  20.8–23.4 MB Transfer, Reduced Motion ignoriert, axe: 1 kritischer + 2 ernste Verstöße.
- Decode-Sheet: `runs/ref-a-lusion/DECODE.md`; Spezifikation: `prototypes/proto-a/SPEC.md`.
- Prototyp A „Field Notes on Motion“ (eigene Gestaltung, statisch, CSP `default-src 'self'`, three.js-Matcaps,
  Lenis, GSAP): **Gate 17 PASS / 0 WARN / 0 FAIL**.

| Fingerabdruck | Referenz A | Prototyp A |
|---|---|---|
| Scroll-Halbwertszeit | 58 ms | 62 ms |
| Median Reveal-Dauer | 1025 ms | 1004 ms |
| Dominantes Easing | expo.out | expo.out |
| Scroll p95 (headless) | 34.7 ms | 20.8 ms |
| Transfer gesamt | 23.4 MB | 2.6 MB |
| Reduced Motion / axe | ignoriert / Verstöße | eingehalten / 0 |

## 4. Wiederverwendbarkeit: Referenz B (cuberto.com: DOM-/Typo-Motion, Lenis, kein Echtzeit-3D)

- Capture: 10 Pässe ohne Fehler (3 Läufe). Ergebnis u. a.: GSAP 3.15 + Lenis 1.3.26 (CONFIRMED), gemessene
  Halbwertszeit 113–117 ms ⇒ **Lenis `lerp` 0.099–0.102, also exakt Lenis' Standardwert 0.1**; Wort-Reveals
  1710 ms expo.out mit 21–28 ms Stagger; Text-Roll- und Liquid-Fill-Hover; 0×0-Cursor-Anker mit Icon-Modus.
- Decode-Sheet: `runs/ref-b-cuberto/DECODE.md`; Spezifikation: `prototypes/proto-b/SPEC.md`.
- Prototyp B „Lumen Atelier“ (gestalterisch anders: Serif, warme Palette, CSS-Lichtobjekte, kein WebGL):
  erster Gate-Lauf **FAIL** (Scroll p95 41 ms). Per Bisektion als Ursache isoliert: Parallax-Ebenen ohne
  eigenen Compositor-Layer → große Glow-Blurs wurden jedes Frame neu gemalt. Fix `will-change: transform`:
  p95 42 → 14 ms. Danach **Gate 17 PASS / 0 WARN / 0 FAIL**.

| Fingerabdruck | Referenz B | Prototyp B |
|---|---|---|
| Scroll-Halbwertszeit | 113 ms | 118 ms |
| Median Reveal-Dauer | 1710 ms | 1703 ms |
| Dominantes Easing | expo.out | expo.out |
| Scroll p95 (headless) | 27.6 ms | 7.1 ms |
| Transfer gesamt | 7.9 MB | 0.45 MB |

## 5. Agenten-Kompatibilität (frische Sessions, Skill im Testprojekt per `install.mjs --project`)

| Agent | Test | Ergebnis |
|---|---|---|
| Claude Code 2.1.301 (`claude -p`) | explizite Aufgabe: Selbsttest ausführen, Lenis-Regel anwenden, Labels, Spec-Datei | alles korrekt (12/12, lerp 0.144, 4 Labels, `spec-template.md`) |
| Claude Code | implizit (Skill nicht genannt, Ziel „Scroll-Gefühl von cuberto.com“) | Skill gewählt, korrekter `capture.mjs`-Befehl inkl. `--settle` |
| OpenAI Codex CLI 0.162 (`codex exec`, Sandbox workspace-write) | explizite Aufgabe | alles korrekt, Selbsttest lief inkl. Browserstart im Sandbox (12/12) |
| Codex | implizit | Skill erkannt, würde zuerst dessen `SKILL.md` lesen |
| Gemini CLI, GitHub Copilot CLI, Cursor | nicht getestet (nicht installiert) | Pfade laut Herstellerdoku: `~/.agents/skills` u. a.; `install.mjs` bedient sie |

Codex öffnete `.agents/skills/web-motion-forensics/SKILL.md` als erste Aktion ohne Suchschritt (konsistent
mit Skill-Erkennung über `.agents/skills`).

## 6. Während der Tests gefundene und behobene Fehler

Werkzeug (`scripts/`):

1. Neues Playwright ohne passenden Browser-Download → automatischer Fallback auf installiertes Chrome/Edge.
2. Selbsttest blockierte den eigenen Fixture-Server (`execFileSync`) → asynchroner `spawn`.
3. `browser.close()` konnte hängen → begrenztes Schließen.
4. Smooth-Scroll-Schätzung: Pixel-Quantisierung, Bezug auf Frame-Index statt Zeit, Endziel-Abhängigkeit → zeitbasierte Regression der Geschwindigkeit (kalibriert, s. o.).
5. Reveals fälschlich als „scroll-gekoppelt“ klassifiziert → Korrelation Eigenschafts- vs. Scrollfortschritt.
6. Opacity-Rundung schnitt flache Kurvenenden ab → 4 Nachkommastellen.
7. Sticky-Pin nur am Element selbst geprüft → Vorfahren (sticky / `.pin-spacer`).
8. Video braucht Playwright-ffmpeg → Fallback ohne Video; Videoaufnahme verlangsamte WebGL-Screenshots massiv → eigener Video-Pass; CDP-Screencast kollidierte mit Video → Intro in eigenem Kontext.
9. Doppelte rAF-Schleifen nach Stop/Start (Frame-Statistik p50 = 0) → Generationszähler.
10. Virtueller Scroll lieferte keine Glättung → Proxy-Element.
11. Stagger mischte unabhängige Animationen → zeitliche Kaskaden.
12. Transfer über alle Reloads summiert (z. B. 23.6 statt ~21 MB) → eindeutige URLs + Initial-Load getrennt.
13. Jank relativ zu 144 Hz zu streng → absolute Schwelle 25 ms.
14. **Scroll-Restaurierung** (Astro ClientRouter speichert Scrollposition in `history.state`) ließ Pässe mitten auf der Seite starten → jede Navigation über `about:blank`.
15. Reduced-Motion-Urteil kippte zwischen Läufen → zwei Kanäle (Stil + Draw Calls), strengere Schwellen.
16. 0×0-Cursor-Anker nicht erkannt; Zuordnung über Text brach bei Cursor-Moduswechsel → kein Größenfilter, stabile IDs.
17. Kurze Split-Überschriften (2–4 Wörter) nicht gesampelt → Schwelle für Überschriften 2.
18. Elemente in fixen Headern als „Pin“ gemeldet → bei nativem Scroll ausgenommen.
19. Report: doppelte Zeilen bei DOM-Duplikaten, defekte Typografie-Tabelle → zusammengeführt/korrigiert.

Rezepte/Dokumentation: CSP-sicheres Vendoring (three-Addons importieren `'three'`), SplitText `aria:'auto'`
auf `<p>` verletzt axe → `aria:'none'`, ScrollTrigger-Reihenfolge bei Pins (Pin-Spacer als Trigger),
Lenis-Formel, `will-change` für Parallax-Ebenen, Bisektions-Methode inkl. CSP-Falle (`bypassCSP`).

## 7. Abschlussverifikation mit der installierten Endversion

Nach allen Korrekturen wurden mit der installierten Kopie (`~/.claude/skills/web-motion-forensics/scripts`)
erneut ausgeführt: Referenz B komplett neu erfasst, beide Prototypen neu erfasst und gegen ihre Referenz
geprüft (Läufe `runs/final-proto-a`, `runs/final-proto-b`, `runs/ref-b-cuberto`).

| Lauf | Gate | Halbwertszeit Ref → Proto | Median Reveal Ref → Proto | Transfer Ref → Proto |
|---|---|---|---|---|
| Prototyp A ↔ lusion.co | 17 PASS / 0 WARN / 0 FAIL | 58 → 61 ms | 1025 → 1004 ms | 23,4 → 2,6 MB |
| Prototyp B ↔ cuberto.com (Neuerfassung) | 17 PASS / 0 WARN / 0 FAIL | 117 → 117 ms | 1703 → 1703 ms | 7,9 → 0,4 MB |

Neuerfassung Referenz B mit Endversion: Lenis-Äquivalent 0,099, Cursor (`div.Cursor`, 0×0, Icon-Modus)
erkannt, 0 Fehl-Pins, Wort-Stagger 21 ms, Reduced Motion ignoriert. Selbsttest der installierten Kopie: 12/12.

## 8. Bekannte Einschränkungen

- Headless-Timing ≠ echte Geräte; Werte schwanken zwischen Läufen (Reduced-Motion-Quote bis ±25 %,
  Scroll-p95 bei Referenz A 28–42 ms). Endgültige Performance-Aussagen mit `--headed` und echten Geräten.
- Virtueller Scroll: Verhältnisse relativ zu einem Proxy-Element; reine Canvas-Seiten liefern keine Scroll-Kopplung.
- GSAP-Tween-Introspektion nur, wenn `window.gsap` existiert (bei cuberto.com nicht: Werte dort gemessen, nicht gelesen).
- Nicht erfasst: WebGL in Workern, Cross-Origin-Stylesheets, geschlossenes Shadow DOM, Audio,
  Bewegungskurven innerhalb eines Canvas (nur über Video/Screenshots).
- Easing-Fit gegen festen Katalog; eigene Kurven erscheinen als „low confidence“.
- Fingerabdruck-Vergleich von Stagger/Pins nur aussagekräftig, wenn gleichartige Elemente gesampelt wurden.
- Bot-Schutz/Login-Wände können die Automatisierung blockieren.
- Getestet nur unter Windows 11 mit Chrome; macOS/Linux und andere Browser nicht geprüft.
