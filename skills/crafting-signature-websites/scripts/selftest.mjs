// Self-check for slop-scan.mjs: the slop fixture must trip these rules, the clean fixture none.
import { execFileSync } from 'node:child_process';
import assert from 'node:assert/strict';
const run = (dir) => { try { return JSON.parse(execFileSync('node', [new URL('slop-scan.mjs', import.meta.url).pathname.replace(/^\/(\w:)/, '$1'), new URL(`test/${dir}`, import.meta.url).pathname.replace(/^\/(\w:)/, '$1'), '--json'], { encoding: 'utf8' })); } catch (e) { return JSON.parse(e.stdout); } };
const ids = new Set(run('slop').map((f) => f.id));
for (const id of ['C1', 'C2', 'C3', 'C4', 'T1', 'L1', 'L2', 'L3', 'L4', 'K3', 'M1', 'M2', 'W1', 'W2', 'W3', 'P1']) assert.ok(ids.has(id), `slop fixture should trigger ${id}`);
assert.deepEqual(run('clean'), [], 'clean fixture should pass');
console.log(`selftest ok: ${ids.size} rules fire on slop, clean passes`);
