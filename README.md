# signature-web-skills

Ein Skill-Paket für Claude Code (und Codex/Agent-Skills-Clients), mit dem ein Modell Websites
baut, die **nicht nach KI aussehen**, zum Inhalt passen und messbar gut sind, mit oder ohne 3D.

Es kombiniert einen eigenen Leit-Skill mit drei bewährten Fremd-Skills und dem Figma-MCP:

| Skill | Rolle |
|---|---|
| **crafting-signature-websites** (eigen) | Leitet den ganzen Ablauf: zwei Abnahmekriterien („nicht KI-gemacht" und „gut"), Gegenstand → Brief mit Ableitungstabelle → Bau → Prüfung → Bewertung. Enthält den **Vault**: 20 vermessene Profi-Seiten aus Handwerk, SaaS und Coaching, Branchen-Synthesen, 10 Lehren und eine Technik-Bibliothek (3D, 2D, Scroll, Zoom/Slide, Motion Graphics, Effekte). |
| **web-motion-forensics** (eigen) | Misst Seiten im echten Browser: Bewegung, WebGL, Ladezeit, Barrierefreiheit, Handy, Reduced Motion. Liefert das Mess-Gate. |
| **design-taste-frontend** (Leonxlnx) | Inventar des Gegenstands, Argument je Abschnitt, Idee + Wettbewerber-Test, „ein lebendiges Element", Browser-Inspektor, frei lizenzierte Archivbilder mit Nachweis. |
| **animate**, **review-animations**, **animation-performance**, **pick-ui-library** (Emil Kowalski) | Bewegung auf Komponentenebene: Häufigkeits-Gate, Zweck, Werkzeug, Kurven, Dauern; strenges Review. |
| **impeccable** (Paul Bakaus) | Audit, Kritik, Feinschliff, Härtung (`/impeccable audit · critique · polish · harden`). |
| **Figma-MCP** | Liest Kundendesigns: Variablen, Frames, Komponenten, Screenshots. |

Wer was entscheidet und wer bei Konflikten gewinnt (z. B. keine Bewegungsquote, keine
Stil-Menüs, Haarlinien nur mit Grund aus dem Gegenstand): `skills/crafting-signature-websites/references/toolchain.md`.

## Ablauf in Kurzform

1. Dossier + Inventar + Argument → Vault lesen (Branche, Lehren) → ggf. Figma-Datei lesen
2. Gegenstand und Idee finden, Wettbewerber-Test, ein lebendiges Element
3. `BRIEF.md`: jede Entscheidung (Farbe, Schrift, Layout, Bewegung, 3D) aus dem Gegenstand abgeleitet
4. Bauen: HTML ohne JS vollständig → CSS → Bewegung/3D als Aufsatz
5. Bewegung: Seitenebene über `vault/techniques/choosing-motion.md`, Komponenten über `animate`
6. Prüfen: drei Scanner, Mess-Gate, Taste-Inspektor, `review-animations`, `impeccable audit/critique`
7. Ansehen und bewerten (Kriterien A und B), dann `impeccable polish`

## Installation

```bash
git clone https://github.com/Mx-ms-procoder/signature-web-skills
cd signature-web-skills
node install.mjs                 # alle Skills nach ~/.claude, ~/.codex, ~/.agents + Playwright/axe
# nur Claude Code:  node install.mjs --agents claude
# in ein Projekt:   node install.mjs --project /pfad/zum/projekt
```
Voraussetzungen: Node 22+, ein installiertes Chrome/Edge (für Messungen und Inspektor).

Figma (optional, für Kundendesigns):
```bash
claude mcp add --transport http --scope user figma https://mcp.figma.com/mcp
```
Danach in Claude Code `/mcp` aufrufen und Figma im Browser anmelden.

Prüfen, ob alles läuft:
```bash
node ~/.claude/skills/crafting-signature-websites/scripts/selftest.mjs
node ~/.claude/skills/crafting-signature-websites/scripts/vault-lint.mjs
node ~/.claude/skills/web-motion-forensics/scripts/selftest.mjs
```

## Benutzen

In Claude Code einfach beschreiben, was gebaut werden soll („Baue eine Website für einen
Dachdecker in Bielefeld, darf gerne 3D haben"). Der Leit-Skill springt über seine Beschreibung
an und ruft die anderen an den vorgesehenen Stellen auf.

## Lizenzen

Die eigenen Bestandteile dieses Repositories stehen unter der [MIT-Lizenz](LICENSE).
Die lizenzierte Nutzung ist auch für kommerzielle Zwecke erlaubt.

Für enthaltene Drittanbieter-Skills und deren Dateien gelten die jeweiligen
Originallizenzen (MIT oder Apache-2.0). Die Lizenztexte verbleiben in den
entsprechenden Ordnern. Siehe [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
