/** ロボットの命令。平らな並びで持ち、loop/if/else/end の入れ子は対応する end で表す。 */
export type Op = 'fwd' | 'left' | 'right' | 'loop' | 'while' | 'if' | 'else' | 'end' | 'call' | 'pick';
export interface Block { op: Op; n?: number; id: number }
export type Dir = 0 | 1 | 2 | 3; // 上右下左
export interface RobotLevel { title: string; story: string; map: string[]; dir: Dir; max: number; ops: Op[]; fn?: number; hint: string[]; solution: string; fnSolution?: string; gems?: number }
/** 地図: # 壁, . 床, S 開始, G ゴール, * 部品 */
export const ROBOT_LEVELS: Record<number, RobotLevel> = {
  1: { title: 'ロボットの目覚め', story: '命令を上から順に並べて、旗まで動かす。', map: ['.....', '..G..', '..#..', 'S....'].map((x) => x), dir: 1, max: 9, ops: ['fwd', 'left', 'right'], hint: ['右へ3マス進んでから、上へ向きを変えます。', '「左を向く」で上を向けます。2マス上がって、また左です。'], solution: 'f f f l f f l f' },
  2: { title: '長い廊下', story: '同じ命令が続く。「くり返す」でまとめる。', map: ['S......G'], dir: 1, max: 3, ops: ['fwd', 'left', 'right', 'loop'], hint: ['「前へ」を7回くり返します。'], solution: '7( f )' },
  3: { title: '同じ景色の回廊', story: '階段の形には、同じ動きのかたまりが隠れている。', map: ['###G', '##..', '#..#', 'S.##'], dir: 1, max: 7, ops: ['fwd', 'left', 'right', 'loop'], hint: ['「前へ・左・前へ・右」が1段分です。', 'それを3回くり返します。'], solution: '3( f l f r )' },
  4: { title: '壁まで進め', story: '廊下の長さが分からない。「前が空いている間」をくり返す。', map: ['#######', '#....G#', '#.#####', '#.#####', '#S#####', '#######'], dir: 0, max: 6, ops: ['fwd', 'left', 'right', 'while', 'if'], hint: ['「前が空いている間」の中に「前へ」を入れると、壁の手前で止まります。', '止まったら右を向いて、もう一度同じことをします。'], solution: 'w( f ) r w( f )' },
  5: { title: '曲がり角の判断', story: '「もし前が空いていれば」で、進むか曲がるかを決める。', map: ['#####', '#G..#', '###.#', '#S..#', '#####'], dir: 1, max: 9, ops: ['fwd', 'left', 'right', 'loop', 'if'], hint: ['前が空いていれば進み、そうでなければ左を向きます。', 'この判断を、8回くり返せば着きます。'], solution: '8( i( f e l ) )' },
  8: { title: '関数の隠れ家', story: '関数Fは、自分自身を呼び出せる。廊下の長さを数えずに、突き当たりから旗まで行こう。', map: ['#G####', '#.####', '#....S', '######'], dir: 3, max: 2, fn: 7, ops: ['fwd', 'left', 'right', 'if', 'call'], hint: ['関数Fの中に「もし前が空いていれば：前へ進み、またFを呼ぶ」と書くと、突き当たりまで進みます。', '「そうでなければ」は、突き当たりに着いたときに動きます。そこで右を向き、前が空いていれば進んでFを呼びます。', 'メインは「Fを呼ぶ」の1つだけ。Fの中身は、もし（前へ・F）そうでなければ（右を向く・もし（前へ・F））です。'], solution: 'c', fnSolution: 'i( f c e r i( f c ) )' },
};
let uid = 1;
export const mk = (op: Op, n?: number): Block => ({ op, n, id: uid++ });
/** 解答の略記を命令列にする（テストと「答えを見る」で使用） */
export function parseShort(s: string): Block[] {
  return s.split(/\s+/).filter(Boolean).flatMap((t): Block[] => {
    if (/^\d+\($/.test(t)) return [mk('loop', parseInt(t))];
    const m: Record<string, Op> = { f: 'fwd', l: 'left', r: 'right', 'w(': 'while', 'i(': 'if', e: 'else', ')': 'end', c: 'call', p: 'pick' };
    return [mk(m[t])];
  });
}
/** end を除いた「使ったブロック数」 */
export const cost = (p: Block[]) => p.filter((b) => b.op !== 'end' && b.op !== 'else').length;
export const depthOf = (p: Block[]) => { let d = 0; return p.map((b) => { if (b.op === 'end' || b.op === 'else') d--; const r = d; if (['loop', 'while', 'if', 'else'].includes(b.op)) d++; return r; }); };

export interface RStep { x: number; y: number; dir: Dir; pc: number; fn: boolean; vars: { k: string; v: string }[]; stack: number; msg?: string }
export interface RResult { steps: RStep[]; ok: boolean; msg: string }
const D = [[0, -1], [1, 0], [0, 1], [-1, 0]];
export function simulate(l: RobotLevel, main: Block[], fn: Block[] = []): RResult {
  const find = (c: string) => { for (let y = 0; y < l.map.length; y++) { const x = l.map[y].indexOf(c); if (x >= 0) return { x, y }; } return { x: 0, y: 0 }; };
  let { x, y } = find('S'), dir = l.dir, n = 0;
  const steps: RStep[] = [{ x, y, dir, pc: -1, fn: false, vars: [], stack: 0 }];
  const open = (dx = 0) => { const [ax, ay] = D[(dir + dx) % 4]; const c = l.map[y + ay]?.[x + ax]; return c !== undefined && c !== '#'; };
  const goal = () => l.map[y][x] === 'G';
  class Stop { constructor(public ok: boolean, public msg: string) {} }
  const run = (p: Block[], isFn: boolean, depth: number) => {
    const match = (i: number, elseToo: boolean) => { let d = 0; for (let j = i + 1; j < p.length; j++) { if (['loop', 'while', 'if'].includes(p[j].op)) d++; else if (p[j].op === 'end') { if (d === 0) return j; d--; } else if (p[j].op === 'else' && d === 0 && elseToo) return j; } return p.length; };
    const loops: { at: number; left: number; total: number }[] = [];
    let i = 0;
    const rec = (msg?: string) => { if (++n > 400) throw new Stop(false, '命令が終わりません。くり返しの条件を見直しましょう。'); steps.push({ x, y, dir, pc: p[i]?.id ?? -1, fn: isFn, stack: depth, msg, vars: loops.map((q, k) => ({ k: `くり返し${loops.length > 1 ? k + 1 : ''}`, v: q.total ? `${q.total - q.left + 1}/${q.total}回目` : `${-q.left}回目` })) }); };
    while (i < p.length) {
      const b = p[i];
      switch (b.op) {
        case 'fwd': if (!open()) { rec('壁にぶつかった'); throw new Stop(false, '壁にぶつかりました。どの命令で止まったか、1歩ずつ確かめましょう。'); } x += D[dir][0]; y += D[dir][1]; rec(); if (goal()) throw new Stop(true, 'ゴール'); i++; break;
        case 'left': dir = ((dir + 3) % 4) as Dir; rec(); i++; break;
        case 'right': dir = ((dir + 1) % 4) as Dir; rec(); i++; break;
        case 'loop': { const cur = loops.find((q) => q.at === i); if (!cur) loops.push({ at: i, left: b.n ?? 2, total: b.n ?? 2 }); else cur.left--; const c = loops.find((q) => q.at === i)!; if (c.left <= 0) { loops.pop(); i = match(i, false) + 1; } else { rec(); i++; } break; }
        case 'while': { let c = loops.find((q) => q.at === i); if (!c) { c = { at: i, left: 0, total: 0 }; loops.push(c); } c.left--; const go = open(); rec(go ? '前は空いている' : '前は壁'); if (go) i++; else { loops.pop(); i = match(i, false) + 1; } break; }
        case 'if': { const go = open(); rec(go ? '前は空いている' : '前は壁'); i = go ? i + 1 : match(i, true) + 1; break; }
        case 'else': i = match(i, false) + 1; break;
        case 'end': { let d = 0, j = i - 1; for (; j >= 0; j--) { if (p[j].op === 'end') d++; else if (['loop', 'while', 'if'].includes(p[j].op)) { if (d === 0) break; d--; } } if (j >= 0 && (p[j].op === 'loop' || p[j].op === 'while')) i = j; else i++; break; }
        case 'call': if (depth > 60) throw new Stop(false, '呼び出しが深くなりすぎました。終わりの条件が必要です。'); rec(`関数Fを呼び出す（深さ${depth + 1}）`); run(fn, true, depth + 1); i++; break;
        default: i++;
      }
    }
  };
  try { run(main, false, 0); return { steps, ok: goal(), msg: goal() ? 'ゴール' : '旗に届いていません。あと何が必要でしょう。' }; }
  catch (e) { if (e instanceof Stop) return { steps, ok: e.ok, msg: e.msg }; throw e; }
}
