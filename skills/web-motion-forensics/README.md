# web-motion-forensics

An agent skill that turns an animation-heavy reference website (2D/3D motion, WebGL, smooth and
scroll-driven animation, page transitions) into **measured evidence → design principles → a buildable
spec → an original prototype → a verified quality gate**. It is a workflow for building that level of
quality again, not a site cloner.

- `SKILL.md`: the workflow the agent follows (agent-neutral, [Agent Skills](https://agentskills.io) format)
- `references/`: decode sheet (4 lenses), spec template, implementation recipes, fingerprints, quality gates
- `scripts/capture.mjs`: Playwright-based forensics capture (one command per site)
- `scripts/gate.mjs`: PASS/WARN/FAIL quality gate + motion fingerprint comparison with the reference
- `scripts/serve.mjs`: static server with production-like CSP headers for testing builds
- `scripts/selftest.mjs`: accuracy check against a fixture with known ground truth

## Requirements

- Node.js ≥ 20 (tested with 24.16), npm
- A Chromium: Playwright's bundled browser, or an installed Google Chrome / Microsoft Edge
  (used automatically as fallback). Optional: `npx playwright install ffmpeg` for `session.webm` video.
- The agent must be allowed to run shell commands and launch a browser.

## Installation

```bash
node install.mjs                          # Claude Code + Codex + ~/.agents/skills (Gemini CLI, Copilot CLI, Cursor)
node install.mjs --agents claude          # only Claude Code
node install.mjs --project /path/to/repo  # project scope: <repo>/.claude/skills and <repo>/.agents/skills
node install.mjs --dry-run                # show targets, change nothing
```

`install.mjs` copies the skill (without `node_modules`) and runs `npm install` in each copy's
`scripts/`. Restart the agent afterwards so it discovers the skill. Manual install: copy the folder
into the agent's skills directory and run `npm install` in `scripts/`.

| Agent | Skills directory (user / project) | Status |
|---|---|---|
| Claude Code | `~/.claude/skills/` / `.claude/skills/` | tested (2.1.301): discovery, explicit + implicit trigger, scripts run |
| OpenAI Codex (CLI, IDE extension) | `$CODEX_HOME/skills/` (default `~/.codex/skills/`) / `.agents/skills/` | tested (CLI 0.162, project scope `.agents/skills`): explicit + implicit trigger, scripts run in sandbox |
| Gemini CLI | `~/.gemini/skills/` or `~/.agents/skills/` / `.gemini/skills/`, `.agents/skills/` | documented by vendor, not tested here |
| GitHub Copilot CLI | `~/.copilot/skills/`, `~/.claude/skills/`, `~/.agents/skills/` / `.github/skills/` | documented by vendor, not tested here |
| Cursor | `~/.cursor/skills/`, `~/.agents/skills/` (also reads `.claude`/`.codex`) | documented by vendor, not tested here |
| Any other agent | point it at `SKILL.md` (e.g. from `AGENTS.md`: "For motion/WebGL reference analysis follow `<path>/SKILL.md`") | works wherever the agent can read files and run Node |

## Usage

Ask the agent, e.g. *"Analyse https://example.com with web-motion-forensics and write a spec for our
landing page"*, or run the tools yourself:

```bash
node scripts/capture.mjs https://reference.example --out runs/ref
node scripts/serve.mjs ./my-build --port 5173 --csp "default-src 'self'"
node scripts/capture.mjs http://127.0.0.1:5173/ --out runs/build
node scripts/gate.mjs runs/build/report.json --compare runs/ref/report.json --budget-mb 3
```

`capture.mjs` options: `--settle <ms>` (preloaders), `--click <css>` (enter gates, cookie banners;
repeatable), `--max-steps <n>`, `--viewport 1440x900`, `--headed` (real GPU timing), `--channel chrome`,
`--no-video`, `--raw` (keep per-frame samples), `--skip intro,sweep,perf,motion,hover,axe,mobile,reduced,video`.

A full capture takes about 2–5 minutes per site (ten passes, each on a fresh navigation).

## What it measures

| Area | How | Label |
|---|---|---|
| Libraries + versions | runtime globals and library-owned DOM markers; bundle string signatures | CONFIRMED / INFERRED |
| GSAP tweens, ScrollTriggers | `gsap.globalTimeline`, `ScrollTrigger.getAll()` | CONFIRMED |
| CSS/WAAPI animations, motion tokens | `document.getAnimations()`, same-origin CSS rules | CONFIRMED |
| three.js scene graph, renderer | `__THREE_DEVTOOLS__` hook | CONFIRMED |
| Shader source | `shaderSource` hook → `shaders/*.glsl` | CONFIRMED |
| Smooth scroll physics | exponential fit of scroll velocity → half-life, Lenis `lerp` equivalent | MEASURED |
| Reveals, durations, easing, stagger | per-frame sampling of up to 90 elements; easing fit against GSAP/CSS curves | MEASURED |
| Pins, parallax, scrub vs. trigger | scroll-coupling analysis (proxy element for virtual scroll) | MEASURED |
| Hover, cursor followers | pointer probes | MEASURED |
| Performance, vitals, weight | rAF frame times, draw calls, long tasks, CLS, LCP, unique transfer | MEASURED |
| Mobile, reduced motion, accessibility | 390 px touch pass, `prefers-reduced-motion` comparison, axe-core | MEASURED |
| Storyboard, intro, video | settled screenshots + contact sheet, CDP screencast, WebM | evidence for visual review |

## Known limitations

See `TEST-REPORT.md` (German) for the full test protocol, numbers and the bugs fixed during testing. In short:

- Headless timing differs from real devices; on software GL (SwiftShader) frame times are meaningless
  (`gate.mjs` downgrades to WARN). Use `--headed` and real devices for final numbers.
- Virtual-scroll sites: scroll position is approximated by a proxy DOM element; canvas-only pages give no
  scroll-coupling numbers (storyboard + video only).
- Not captured: WebGL in Web Workers/OffscreenCanvas, cross-origin stylesheets, closed shadow DOM,
  canvas-internal motion curves (only visible in video/screenshots), audio.
- Easing fits use a fixed catalogue; custom curves show as high RMSE ("low confidence").
- Reduced-motion and timing metrics vary between runs (~±25 %); compare ranges, not single numbers.
- Login-walled or bot-protected sites may block automation (use `--headed`, or analyse manually).
- Tested on Windows 11 + Chrome 155 only; macOS/Linux should work (plain Node + Playwright) but are untested.
- Captured shaders/bundles are for study only. The skill's rules forbid copying assets, code, text or brand.
