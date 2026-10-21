#!/usr/bin/env node
// Installs every skill in ./skills into the agent skill directories and the capture tooling.
// Usage: node install.mjs [--agents claude,codex,agents] [--project <dir>] [--no-deps] [--dry-run]
//   claude → ~/.claude/skills · codex → $CODEX_HOME/skills (~/.codex/skills) · agents → ~/.agents/skills
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const argv = process.argv.slice(2);
const val = (f, d) => (argv.includes(f) ? argv[argv.indexOf(f) + 1] : d);
const agents = val('--agents', 'claude,codex,agents').split(',').map((s) => s.trim());
const project = val('--project', null);
const dry = argv.includes('--dry-run'), noDeps = argv.includes('--no-deps');
const home = os.homedir();
const roots = project
  ? { claude: path.join(project, '.claude', 'skills'), codex: path.join(project, '.agents', 'skills'), agents: path.join(project, '.agents', 'skills') }
  : { claude: path.join(home, '.claude', 'skills'), codex: path.join(process.env.CODEX_HOME || path.join(home, '.codex'), 'skills'), agents: path.join(home, '.agents', 'skills') };
const targets = [...new Set(agents.map((a) => roots[a]).filter(Boolean))];
const skills = fs.readdirSync(path.join(here, 'skills'));
const skip = (p) => /[\\/](node_modules|mf-out|\.taste-skill)([\\/]|$)/.test(p);

for (const root of targets) for (const s of skills) {
  const dest = path.join(root, s);
  console.log(`${dry ? '[dry-run] ' : ''}${s} → ${dest}${fs.existsSync(dest) ? ' (replacing)' : ''}`);
  if (dry) continue;
  fs.rmSync(dest, { recursive: true, force: true });
  fs.cpSync(path.join(here, 'skills', s), dest, { recursive: true, filter: (p) => !skip(p) });
  if (s === 'web-motion-forensics' && !noDeps) execSync('npm install --no-audit --no-fund', { cwd: path.join(dest, 'scripts'), stdio: 'inherit' });
}
if (!dry) console.log(`
Done. Restart the agent so it discovers the skills.
Checks:   node ~/.claude/skills/crafting-signature-websites/scripts/selftest.mjs
          node ~/.claude/skills/crafting-signature-websites/scripts/vault-lint.mjs
          node ~/.claude/skills/web-motion-forensics/scripts/selftest.mjs
Figma:    claude mcp add --transport http --scope user figma https://mcp.figma.com/mcp
          then run /mcp in Claude Code and authenticate figma in the browser.`);
