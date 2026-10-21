#!/usr/bin/env node
// Minimal static server for verifying builds under production-like headers (no dependencies).
// Usage: node serve.mjs <dir> [--port 5173] [--csp "default-src 'self'"]   (prints the URL)
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';

const argv = process.argv.slice(2);
const dir = path.resolve(argv.find((a, i) => !a.startsWith('--') && !['--port', '--csp'].includes(argv[i - 1])) || '.');
const port = argv.includes('--port') ? +argv[argv.indexOf('--port') + 1] : 5173;
const csp = argv.includes('--csp') ? argv[argv.indexOf('--csp') + 1] : null;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.avif': 'image/avif', '.woff2': 'font/woff2', '.glb': 'model/gltf-binary', '.mp4': 'video/mp4', '.webm': 'video/webm', '.ktx2': 'image/ktx2', '.wasm': 'application/wasm' };

http.createServer((req, res) => {
  let p = path.join(dir, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (!p.startsWith(dir)) { res.writeHead(403).end(); return; }
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  fs.readFile(p, (err, body) => {
    if (err) { res.writeHead(404, { 'content-type': 'text/plain' }).end('not found'); return; }
    const headers = { 'content-type': types[path.extname(p)] || 'application/octet-stream', 'cache-control': 'no-store' };
    if (csp) headers['content-security-policy'] = csp;
    res.writeHead(200, headers).end(body);
  });
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}/  (${dir}${csp ? ', CSP: ' + csp : ''})`));
