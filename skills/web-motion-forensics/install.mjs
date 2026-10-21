#!/usr/bin/env node
// Copy this skill into agent skill directories and install the capture tooling.
// Usage: node install.mjs [--agents claude,codex,agents] [--project <dir>] [--no-deps] [--dry-run]
//   claude → ~/.claude/skills       (Claude Code)
//   codex  → $CODEX_HOME/skills     (OpenAI Codex CLI/IDE; default ~/.codex/skills)
//   agents → ~/.agents/skills       (Gemini CLI, GitHub Copilot CLI, Cursor, other Agent-Skills clients)
//   --project <dir> installs into <dir>/.claude/skills and <dir>/.agents/skills instead of the home dirs.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const src = path.dirname(fileURLToPath(import.meta.url));
const name = path.basename(src);
const argv = process.argv.slice(2);
const val = (f, d) => (argv.includes(f) ? argv[argv.indexOf(f) + 1] : d);
const agents = val('--agents', 'claude,codex,agents').split(',').map((s) => s.trim());
const project = val('--project', null);
const dry = argv.includes('--dry-run'), noDeps = argv.includes('--no-deps');
const home = os.homedir();
const roots = project
  ? { claude: path.join(project, '.claude', 'skills'), agents: path.join(project, '.agents', 'skills'), codex: path.join(project, '.agents', 'skills') }
  : { claude: path.join(home, '.claude', 'skills'), codex: path.join(process.env.CODEX_HOME || path.join(home, '.codex'), 'skills'), agents: path.join(home, '.agents', 'skills') };

const targets = [...new Set(agents.map((a) => roots[a]).filter(Boolean))].map((r) => path.join(r, name));
const skip = (p) => /[\\/](node_modules|mf-out)([\\/]|$)/.test(p);
for (const dest of targets) {
  console.log(`${dry ? '[dry-run] ' : ''}install → ${dest}${fs.existsSync(dest) ? ' (replacing existing copy)' : ''}`);
  if (dry) continue;
  fs.rmSync(dest, { recursive: true, force: true });
  fs.cpSync(src, dest, { recursive: true, filter: (p) => !skip(p) });
  if (!noDeps) execSync('npm install --no-audit --no-fund', { cwd: path.join(dest, 'scripts'), stdio: 'inherit' });
}
if (!dry) console.log(`\nDone. Restart the agent session so it discovers "${name}". Verify: node <skill>/scripts/selftest.mjs`);
