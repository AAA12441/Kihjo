// PWAアイコンを、ピクセルの定義から直接 PNG にする（外部ライブラリ不要）
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
const half = '......yy .......a ..aaaaaa .aaaaaaa .akkkkkk .akkbbkk .akkbbkk .akkkkkk .aaaaaaa aa.aaaaa a..abbbb ...aaaaa ...aa... ..aaa...'.split(' ');
const pal = { a: [91, 214, 232], b: [217, 247, 255], k: [22, 32, 63], y: [245, 192, 74] }, N = 32;
const at = (x, y) => { const sx = x - 8, sy = y - 9; if (sy >= 0 && sy < half.length && sx >= 0 && sx < 16) { const c = (half[sy] + [...half[sy]].reverse().join(''))[sx]; if (c !== '.') return pal[c]; } if (y === 23 || (y === 27 && x % 7 > 1)) return [62, 207, 142]; if (y > 23) return [28, 84, 88]; if ((x * 7 + y * 13) % 41 === 0) return [120, 150, 220]; return y < 12 ? [11, 20, 48] : [20, 34, 78]; };
const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length, 0); b.write(t, 4, 'latin1'); d.copy(b, 8); b.writeUInt32BE(crc32(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
mkdirSync('public/icons', { recursive: true });
for (const S of [192, 512]) {
  const raw = Buffer.alloc((S * 3 + 1) * S), h = Buffer.alloc(13); h.writeUInt32BE(S, 0); h.writeUInt32BE(S, 4); h[8] = 8; h[9] = 2;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) at(Math.floor((x / S) * N), Math.floor((y / S) * N)).forEach((v, i) => { raw[y * (S * 3 + 1) + 1 + x * 3 + i] = v; });
  writeFileSync(`public/icons/icon-${S}.png`, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', h), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])); console.log(`icon-${S}.png`);
}
