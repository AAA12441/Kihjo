// 使っている文字だけを残してフォントを軽くする。元の TTF は FONT_SRC で指定する（既定: scripts/font-src）。
// 取得元: https://github.com/google/fonts の ofl/dotgothic16 と ofl/bizudpgothic
import { mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import subset from 'subset-font';
const src = process.env.FONT_SRC ?? 'scripts/font-src', chars = new Set();
for (let i = 0x20; i < 0x7f; i++) chars.add(String.fromCharCode(i));
for (let i = 0x3041; i <= 0x30ff; i++) chars.add(String.fromCharCode(i));
for (let i = 0xff01; i <= 0xff5e; i++) chars.add(String.fromCharCode(i));
const walk = (d) => readdirSync(d).forEach((f) => { const p = join(d, f); if (statSync(p).isDirectory()) walk(p); else if (/\.(tsx?|json)$/.test(f)) for (const c of readFileSync(p, 'utf8')) chars.add(c); });
walk('src'); mkdirSync('public/fonts', { recursive: true });
const find = (n) => join(src, readdirSync(src).find((f) => f.endsWith(n)));
for (const [a, b] of [['DotGothic16-Regular.ttf', 'DotGothic16'], ['BIZUDPGothic-Regular.ttf', 'BIZUDPGothic-Regular'], ['BIZUDPGothic-Bold.ttf', 'BIZUDPGothic-Bold']]) {
  const out = await subset(readFileSync(find(a)), [...chars].join(''), { targetFormat: 'woff2' }); writeFileSync(`public/fonts/${b}.woff2`, out); console.log(b, chars.size, '文字', Math.round(out.length / 1024), 'KB');
}
