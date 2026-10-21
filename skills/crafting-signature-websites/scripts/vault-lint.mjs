#!/usr/bin/env node
// Checks the vault: every [[link]] resolves to a note, every site note is filled in and linked
// from its sector note. Exit 1 on problems. Usage: node vault-lint.mjs [vaultDir]
import fs from 'node:fs';
import path from 'node:path';

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, '$1'));
const vault = process.argv[2] || path.join(here, '..', 'references', 'vault');
const notes = new Map();
const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => {
  const p = path.join(d, e.name);
  if (e.isDirectory()) walk(p); else if (e.name.endsWith('.md')) notes.set(e.name.slice(0, -3), fs.readFileSync(p, 'utf8'));
});
walk(vault);

const problems = [];
for (const [name, text] of notes) {
  for (const [, link] of text.matchAll(/\[\[([^\]|#]+)/g)) if (!notes.has(link.trim())) problems.push(`${name}: dead link [[${link}]]`);
  if (/^type: site/m.test(text)) {
    const cat = (text.match(/^category: (\S+)/m) || [])[1];
    for (const field of ['Artifact', 'Concept sentence', 'Silhouette', 'Type voice', 'Palette logic', 'Motion grammar', 'Trust devices', 'Conversion path'])
      if (new RegExp(`^- ${field}:\\s*$`, 'm').test(text)) problems.push(`${name}: "${field}" not filled`);
    for (const sec of ['Principles', 'Theirs', 'Defaults']) if (new RegExp(`## ${sec}[^\\n]*\\n-\\s*\\n`).test(text)) problems.push(`${name}: section ${sec} empty`);
    if (cat && notes.has(cat) && !notes.get(cat).includes(`[[${name}]]`)) problems.push(`${name}: not linked from [[${cat}]]`);
  }
}
problems.forEach((p) => console.log('✗', p));
console.log(`${notes.size} notes · ${problems.length} problems → ${problems.length ? 'FAIL' : 'PASS'}`);
process.exit(problems.length ? 1 : 0);
