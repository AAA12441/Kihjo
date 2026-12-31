// GitHub Pages と同じサブパス（/Kihjo/）で dist を配信する。E2Eと手元での確認用
import { createServer } from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join, normalize } from 'node:path';
const base = process.env.SUB ?? '/Kihjo/', port = Number(process.env.PORT ?? 4173), T = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.woff2': 'font/woff2', '.png': 'image/png', '.wasm': 'application/wasm', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8' };
createServer((q, r) => {
  const p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (p === base.slice(0, -1)) { r.writeHead(301, { location: base }); return r.end(); }
  const f = p.startsWith(base) ? join('dist', normalize(p.slice(base.length)) || 'index.html') : '', file = f.endsWith('/') || f === 'dist/.' ? 'dist/index.html' : f;
  if (!file || !file.startsWith('dist') || !existsSync(file) || statSync(file).isDirectory()) { r.writeHead(404); return r.end('404'); }
  r.writeHead(200, { 'content-type': T[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' }); r.end(readFileSync(file));
}).listen(port, () => console.log(`http://localhost:${port}${base}`));
