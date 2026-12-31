/**
 * 擬似言語インタプリタ。IPAの擬似言語の書き方に寄せた文法を解析し、1行ごとの変数の状態を記録する。
 * 科目Bの問題の正解検証と、ゲーム内のステップ実行デバッガの両方で使う。
 */
export type Val = number | string | boolean | null | Val[];
export interface Frame { fn: string; vars: Record<string, Val> }
export interface Step { line: number; frames: Frame[]; out: string[]; calls: number }
export interface RunResult { value: Val | undefined; steps: Step[]; out: string[]; count: number; error?: string }

export class PseudoError extends Error { constructor(msg: string, public line = -1) { super(msg); } }

// ---------- 字句解析 ----------
type Tok = { k: 'num' | 'str' | 'id' | 'op' | 'end'; v: string };
const OPMAP: Record<string, string> = { '＋': '+', '－': '-', '−': '-', '＝': '=', '＜': '<', '＞': '>', '（': '(', '）': ')', '，': ',', '｛': '{', '｝': '}', '［': '[', '］': ']', '　': ' ' };
const WORDS = ['の要素数', 'の商', 'を出力する', 'の末尾に', 'を追加する', '未定義'];

function lex(src: string, line: number): Tok[] {
  const s = [...src].map((c) => OPMAP[c] ?? c).join('');
  const out: Tok[] = [];
  let i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === ' ') { i++; continue; }
    if (s.startsWith('/*', i)) { const e = s.indexOf('*/', i); i = e < 0 ? s.length : e + 2; continue; }
    if (s.startsWith('//', i)) break;
    const w = WORDS.find((x) => s.startsWith(x, i));
    if (w) { out.push({ k: 'op', v: w }); i += w.length; continue; }
    if (/[0-9]/.test(c)) { const m = /^[0-9]+(\.[0-9]+)?/.exec(s.slice(i))!; out.push({ k: 'num', v: m[0] }); i += m[0].length; continue; }
    if (c === '"') { const e = s.indexOf('"', i + 1); if (e < 0) throw new PseudoError('文字列が閉じられていません', line); out.push({ k: 'str', v: s.slice(i + 1, e) }); i = e + 1; continue; }
    if (/[A-Za-z_]/.test(c)) { const m = /^[A-Za-z_][A-Za-z0-9_]*/.exec(s.slice(i))!; out.push({ k: ['mod', 'and', 'or', 'not'].includes(m[0]) ? 'op' : 'id', v: m[0] }); i += m[0].length; continue; }
    if ('+-×÷=≠≦≧<>()[]{},←:'.includes(c)) { out.push({ k: 'op', v: c }); i++; continue; }
    throw new PseudoError(`読めない文字「${c}」があります`, line);
  }
  out.push({ k: 'end', v: '' });
  return out;
}

// ---------- 構文木 ----------
type Expr =
  | { t: 'lit'; v: Val } | { t: 'var'; n: string } | { t: 'arr'; items: Expr[] } | { t: 'idx'; a: Expr; i: Expr[] }
  | { t: 'call'; n: string; args: Expr[] } | { t: 'bin'; op: string; l: Expr; r: Expr } | { t: 'un'; op: string; e: Expr } | { t: 'len'; e: Expr } | { t: 'quo'; e: Expr };
type Stmt =
  | { t: 'decl'; line: number; items: { n: string; e?: Expr }[] } | { t: 'set'; line: number; target: Expr; e: Expr }
  | { t: 'if'; line: number; arms: { line: number; c: Expr | null; body: Stmt[] }[] } | { t: 'while'; line: number; c: Expr; body: Stmt[] }
  | { t: 'do'; line: number; end: number; c: Expr; body: Stmt[] } | { t: 'for'; line: number; v: string; from: Expr; to: Expr; step: Expr; dir: 1 | -1; body: Stmt[] }
  | { t: 'ret'; line: number; e?: Expr } | { t: 'out'; line: number; e: Expr } | { t: 'push'; line: number; a: Expr; e: Expr } | { t: 'expr'; line: number; e: Expr };
interface Fn { name: string; params: string[]; body: Stmt[]; line: number }

class ExprParser {
  p = 0;
  constructor(public toks: Tok[], public line: number) {}
  get cur() { return this.toks[this.p]; }
  is(v: string) { return this.cur.k === 'op' && this.cur.v === v; }
  eat(v: string) { if (!this.is(v)) throw new PseudoError(`「${v}」が必要です`, this.line); this.p++; }
  take(v: string) { if (this.is(v)) { this.p++; return true; } return false; }
  end() { if (this.cur.k !== 'end') throw new PseudoError(`「${this.cur.v}」の書き方が正しくありません`, this.line); }
  expr(): Expr { let l = this.and(); while (this.take('or')) l = { t: 'bin', op: 'or', l, r: this.and() }; return l; }
  and(): Expr { let l = this.cmp(); while (this.take('and')) l = { t: 'bin', op: 'and', l, r: this.cmp() }; return l; }
  cmp(): Expr {
    const l = this.add();
    for (const op of ['=', '≠', '≦', '≧', '<', '>']) if (this.take(op)) return { t: 'bin', op, l, r: this.add() };
    return l;
  }
  add(): Expr { let l = this.mul(); for (;;) { if (this.take('+')) l = { t: 'bin', op: '+', l, r: this.mul() }; else if (this.take('-')) l = { t: 'bin', op: '-', l, r: this.mul() }; else return l; } }
  mul(): Expr {
    let l = this.unary();
    for (;;) {
      if (this.take('×')) l = { t: 'bin', op: '×', l, r: this.unary() };
      else if (this.take('÷')) l = { t: 'bin', op: '÷', l, r: this.unary() };
      else if (this.take('mod')) l = { t: 'bin', op: 'mod', l, r: this.unary() };
      else if (this.take('の商')) l = { t: 'quo', e: l };
      else return l;
    }
  }
  unary(): Expr { if (this.take('not')) return { t: 'un', op: 'not', e: this.unary() }; if (this.take('-')) return { t: 'un', op: '-', e: this.unary() }; if (this.take('+')) return this.unary(); return this.post(); }
  post(): Expr {
    let e = this.prim();
    for (;;) {
      if (this.take('[')) { const i = [this.expr()]; while (this.take(',')) i.push(this.expr()); this.eat(']'); e = { t: 'idx', a: e, i }; }
      else if (this.take('の要素数')) e = { t: 'len', e };
      else return e;
    }
  }
  prim(): Expr {
    const t = this.cur;
    if (t.k === 'num') { this.p++; return { t: 'lit', v: Number(t.v) }; }
    if (t.k === 'str') { this.p++; return { t: 'lit', v: t.v }; }
    if (this.take('未定義')) return { t: 'lit', v: null };
    if (this.take('(')) { const e = this.expr(); this.eat(')'); return e; }
    if (this.take('{')) { const items: Expr[] = []; if (!this.is('}')) { items.push(this.expr()); while (this.take(',')) items.push(this.expr()); } this.eat('}'); return { t: 'arr', items }; }
    if (t.k === 'id') {
      this.p++;
      if (t.v === 'true') return { t: 'lit', v: true };
      if (t.v === 'false') return { t: 'lit', v: false };
      if (this.take('(')) { const args: Expr[] = []; if (!this.is(')')) { args.push(this.expr()); while (this.take(',')) args.push(this.expr()); } this.eat(')'); return { t: 'call', n: t.v, args }; }
      return { t: 'var', n: t.v };
    }
    throw new PseudoError(t.k === 'end' ? '式が途中で終わっています' : `「${t.v}」の書き方が正しくありません`, this.line);
  }
}
const parseExpr = (s: string, line: number) => { const p = new ExprParser(lex(s, line), line); const e = p.expr(); p.end(); return e; };

const TYPE = /^(大域[:：]\s*)?(整数型|実数型|文字型|文字列型|論理型)(の配列|の二次元配列)?\s*[:：]\s*/;
const norm = (s: string) => s.replace(/（/g, '(').replace(/）/g, ')').replace(/：/g, ':').replace(/，/g, ',').replace(/\/\*.*?\*\//g, '').replace(/\/\/.*$/, '').trim();

function splitTop(s: string) {
  const out: string[] = []; let d = 0, cur = '', q = false;
  for (const c of s) { if (c === '"') q = !q; if (!q) { if ('({[（｛［'.includes(c)) d++; if (')}]）｝］'.includes(c)) d--; } if (c === ',' && d === 0 && !q) { out.push(cur); cur = ''; } else cur += c; }
  out.push(cur); return out;
}

export interface Program { fns: Record<string, Fn>; globals: Stmt[]; main?: Fn }
export function parse(src: string): Program {
  const lines = src.split('\n').map(norm);
  let p = 0;
  const fns: Record<string, Fn> = {}; const globals: Stmt[] = [];
  const cond = (s: string, kw: string, line: number) => { const m = new RegExp(`^${kw}\\s*\\((.*)\\)$`).exec(s); if (!m) throw new PseudoError(`${kw} の条件は ( ) で囲みます`, line); return parseExpr(m[1], line); };
  const decl = (s: string, line: number): Stmt => {
    const rest = s.replace(TYPE, '');
    const items = splitTop(rest).map((x) => { const [n, ...e] = x.split('←'); const name = n.trim(); if (!/^[A-Za-z_]\w*$/.test(name)) throw new PseudoError(`変数名「${name}」が正しくありません`, line); return { n: name, e: e.length ? parseExpr(e.join('←'), line) : undefined }; });
    return { t: 'decl', line, items };
  };
  const block = (stops: RegExp): Stmt[] => {
    const body: Stmt[] = [];
    while (p < lines.length) {
      const s = lines[p], line = p;
      if (!s) { p++; continue; }
      if (s.startsWith('○') || stops.test(s)) return body;
      p++;
      if (TYPE.test(s)) { body.push(decl(s, line)); continue; }
      if (/^if\b/.test(s)) {
        const arms: { line: number; c: Expr | null; body: Stmt[] }[] = [{ line, c: cond(s, 'if', line), body: block(/^(elseif|else|endif)\b/) }];
        for (;;) {
          const h = lines[p], hl = p; p++;
          if (h === undefined) throw new PseudoError('endif がありません', line);
          if (h === 'endif') break;
          if (h.startsWith('elseif')) arms.push({ line: hl, c: cond(h, 'elseif', hl), body: block(/^(elseif|else|endif)\b/) });
          else if (h === 'else') arms.push({ line: hl, c: null, body: block(/^(elseif|else|endif)\b/) });
          else throw new PseudoError('endif がありません', line);
        }
        body.push({ t: 'if', line, arms }); continue;
      }
      if (/^while\b/.test(s)) { const c = cond(s, 'while', line); const b = block(/^endwhile\b/); if (lines[p] !== 'endwhile') throw new PseudoError('endwhile がありません', line); p++; body.push({ t: 'while', line, c, body: b }); continue; }
      if (s === 'do') { const b = doBlock(); const end = p; const c = cond(lines[p] ?? '', 'while', line); p++; body.push({ t: 'do', line, end, c, body: b }); continue; }
      if (/^for\b/.test(s)) {
        const m = /^for\s*\(\s*([A-Za-z_]\w*)\s*を\s*(.+?)\s*から\s*(.+?)\s*まで\s*(.+?)\s*ずつ(増やす|減らす)\s*\)$/.exec(s);
        if (!m) throw new PseudoError('for の書き方が正しくありません', line);
        const b = block(/^endfor\b/); if (lines[p] !== 'endfor') throw new PseudoError('endfor がありません', line); p++;
        body.push({ t: 'for', line, v: m[1], from: parseExpr(m[2], line), to: parseExpr(m[3], line), step: parseExpr(m[4], line), dir: m[5] === '増やす' ? 1 : -1, body: b }); continue;
      }
      if (/^return\b/.test(s)) { const r = s.slice(6).trim(); body.push({ t: 'ret', line, e: r ? parseExpr(r, line) : undefined }); continue; }
      const ps = new ExprParser(lex(s, line), line);
      const e = ps.expr();
      if (ps.take('を出力する')) { ps.end(); body.push({ t: 'out', line, e }); continue; }
      if (ps.take('の末尾に')) { const v = ps.expr(); ps.eat('を追加する'); ps.end(); body.push({ t: 'push', line, a: e, e: v }); continue; }
      if (ps.take('←')) { const v = ps.expr(); ps.end(); if (e.t !== 'var' && e.t !== 'idx') throw new PseudoError('代入先が正しくありません', line); body.push({ t: 'set', line, target: e, e: v }); continue; }
      ps.end();
      if (e.t !== 'call') throw new PseudoError('文として読めません', line);
      body.push({ t: 'expr', line, e });
    }
    return body;
  };
  // do の本体では、対応する後判定の while（endwhile を伴わない）で止まる
  const doBlock = (): Stmt[] => {
    const save = p; let depth = 0;
    for (let i = p; i < lines.length; i++) {
      const s = lines[i];
      if (s === 'do') depth++;
      else if (/^while\b/.test(s)) {
        let d = 0, closed = false;
        for (let j = i + 1; j < lines.length; j++) { if (lines[j].startsWith('○')) break; if (/^while\b/.test(lines[j])) d++; if (lines[j] === 'endwhile') { if (d === 0) { closed = true; break; } d--; } }
        if (closed) continue;
        if (depth === 0) { const sub = lines.slice(); lines[i] = '__dowhile__'; p = save; const b = block(/^__dowhile__$/); lines[i] = sub[i]; p = i; return b; }
        depth--;
      }
    }
    throw new PseudoError('do に対応する while がありません', save - 1);
  };
  let main: Fn | undefined;
  while (p < lines.length) {
    const s = lines[p], line = p;
    if (!s) { p++; continue; }
    if (s.startsWith('○')) {
      const m = /^○\s*(?:[^:()]+:\s*)?([A-Za-z_]\w*)\s*\((.*)\)$/.exec(s);
      if (!m) throw new PseudoError('手続・関数の宣言が正しくありません', line);
      p++;
      const params = m[2].trim() ? splitTop(m[2]).map((x) => x.split(':').pop()!.trim()) : [];
      const fn = { name: m[1], params, line, body: block(/^$a/) };
      fns[m[1]] = fn; main ??= fn;
    } else if (TYPE.test(s)) { globals.push(decl(s, line)); p++; }
    else throw new PseudoError('手続の外に文があります', line);
  }
  return { fns, globals, main };
}

// ---------- 実行 ----------
class Ret { constructor(public v: Val | undefined) {} }
const clone = (v: Val): Val => (Array.isArray(v) ? v.map(clone) : v);
export const show = (v: Val | undefined): string => v === undefined || v === null ? '未定義' : Array.isArray(v) ? `{${v.map(show).join(', ')}}` : typeof v === 'string' ? `"${v}"` : typeof v === 'number' ? String(Math.round(v * 1e6) / 1e6) : String(v);

export function run(src: string, call?: string, opt: { maxSteps?: number; record?: boolean } = {}): RunResult {
  const max = opt.maxSteps ?? 4000, record = opt.record ?? true;
  const steps: Step[] = [], out: string[] = [];
  let count = 0, calls = 0;
  let last = -1;
  try {
    const prog = parse(src);
    const G: Record<string, Val> = {};
    const stack: Frame[] = [];
    const undef = Symbol();
    const top = () => stack[stack.length - 1];
    const scope = (n: string) => (stack.length && n in top().vars ? top().vars : n in G ? G : undefined);
    const tick = (line: number) => {
      last = line; count++;
      if (count > max) throw new PseudoError('処理が終わりません（無限ループの可能性があります）', line);
      if (record) steps.push({ line, frames: [...(Object.keys(G).length ? [{ fn: '大域', vars: G }] : []), ...stack].map((f) => ({ fn: f.fn, vars: Object.fromEntries(Object.entries(f.vars).map(([k, v]) => [k, clone(v)])) })), out: [...out], calls });
    };
    const num = (v: Val | undefined, line: number): number => { if (typeof v !== 'number') throw new PseudoError('未定義の値、または数ではない値で計算しています', line); return v; };
    const index = (a: Val | undefined, i: number, line: number): Val[] => {
      if (!Array.isArray(a)) throw new PseudoError('配列ではないものに要素番号を付けています', line);
      if (!Number.isInteger(i) || i < 1 || i > a.length) throw new PseudoError(`要素番号 ${i} は配列の範囲外です`, line);
      return a;
    };
    const ev = (e: Expr, line: number): Val => {
      switch (e.t) {
        case 'lit': return e.v;
        case 'var': { const s = scope(e.n); if (!s) throw new PseudoError(`変数 ${e.n} は宣言されていません`, line); return s[e.n]; }
        case 'arr': return e.items.map((x) => ev(x, line));
        case 'len': { const a = ev(e.e, line); if (!Array.isArray(a)) throw new PseudoError('配列ではありません', line); return a.length; }
        case 'quo': return Math.trunc(num(ev(e.e, line), line));
        case 'idx': { let a = ev(e.a, line); for (const ie of e.i) { const i = num(ev(ie, line), line); a = index(a, i, line)[i - 1]; } return a; }
        case 'un': { const v = ev(e.e, line); return e.op === 'not' ? !v : -num(v, line); }
        case 'call': { const args = e.args.map((a) => ev(a, line)); const r = invoke(e.n, args, line); last = line; return r === undefined ? null : r; }
        case 'bin': {
          if (e.op === 'and') return Boolean(ev(e.l, line)) && Boolean(ev(e.r, line));
          if (e.op === 'or') return Boolean(ev(e.l, line)) || Boolean(ev(e.r, line));
          const l = ev(e.l, line), r = ev(e.r, line);
          if (e.op === '=') return l === r;
          if (e.op === '≠') return l !== r;
          if (e.op === '+' && (typeof l === 'string' || typeof r === 'string')) return String(l) + String(r);
          if (typeof l === 'string' && typeof r === 'string') { if (e.op === '<') return l < r; if (e.op === '>') return l > r; if (e.op === '≦') return l <= r; if (e.op === '≧') return l >= r; }
          const a = num(l, line), b = num(r, line);
          switch (e.op) {
            case '+': return a + b; case '-': return a - b; case '×': return a * b;
            case '÷': if (b === 0) throw new PseudoError('0で割っています', line); return a / b;
            case 'mod': if (b === 0) throw new PseudoError('0で割っています', line); return ((a % b) + b) % b;
            case '<': return a < b; case '>': return a > b; case '≦': return a <= b; case '≧': return a >= b;
          }
        }
      }
      throw new PseudoError('計算できない式です', line);
    };
    const assign = (t: Expr, v: Val, line: number) => {
      if (t.t === 'var') { const s = scope(t.n); if (!s) throw new PseudoError(`変数 ${t.n} は宣言されていません`, line); s[t.n] = v; return; }
      if (t.t !== 'idx') return;
      let a = ev(t.a, line);
      t.i.forEach((ie, k) => { const i = num(ev(ie, line), line); const arr = index(a, i, line); if (k === t.i.length - 1) arr[i - 1] = v; else a = arr[i - 1]; });
    };
    const exec = (body: Stmt[]) => {
      for (const s of body) {
        if (s.t === 'decl') { tick(s.line); const vars = stack.length ? top().vars : G; for (const it of s.items) vars[it.n] = it.e ? ev(it.e, s.line) : null; }
        else if (s.t === 'set') { tick(s.line); assign(s.target, ev(s.e, s.line), s.line); }
        else if (s.t === 'out') { tick(s.line); const v = ev(s.e, s.line); out.push(typeof v === 'string' ? v : show(v)); }
        else if (s.t === 'push') { tick(s.line); const a = ev(s.a, s.line); if (!Array.isArray(a)) throw new PseudoError('配列ではありません', s.line); a.push(ev(s.e, s.line)); }
        else if (s.t === 'expr') { tick(s.line); ev(s.e, s.line); }
        else if (s.t === 'ret') { tick(s.line); throw new Ret(s.e ? ev(s.e, s.line) : undefined); }
        else if (s.t === 'if') { for (const a of s.arms) { if (a.c) { tick(a.line); if (!ev(a.c, a.line)) continue; } exec(a.body); break; } }
        else if (s.t === 'while') { for (;;) { tick(s.line); if (!ev(s.c, s.line)) break; exec(s.body); } }
        else if (s.t === 'do') { for (;;) { exec(s.body); tick(s.end); if (!ev(s.c, s.end)) break; } }
        else {
          const from = num(ev(s.from, s.line), s.line);
          assign({ t: 'var', n: s.v }, from, s.line);
          for (;;) {
            tick(s.line);
            const i = num(ev({ t: 'var', n: s.v }, s.line), s.line), to = num(ev(s.to, s.line), s.line), st = num(ev(s.step, s.line), s.line);
            if (s.dir === 1 ? i > to : i < to) break;
            exec(s.body);
            assign({ t: 'var', n: s.v }, num(ev({ t: 'var', n: s.v }, s.line), s.line) + s.dir * st, s.line);
          }
        }
      }
    };
    const invoke = (n: string, args: Val[], line: number): Val | undefined => {
      const f = prog.fns[n];
      if (!f) throw new PseudoError(`関数 ${n} がありません`, line);
      if (args.length !== f.params.length) throw new PseudoError(`${n} の引数の数が合いません`, line);
      if (stack.length > 200) throw new PseudoError('呼び出しが深すぎます（終わりの条件を確かめてください）', line);
      calls++;
      stack.push({ fn: n, vars: Object.fromEntries(f.params.map((p, i) => [p, args[i]])) });
      let r: Val | undefined | typeof undef = undef;
      try { exec(f.body); } catch (e) { if (e instanceof Ret) r = e.v; else throw e; }
      stack.pop();
      return r === undef ? undefined : (r as Val | undefined);
    };
    exec(prog.globals);
    let value: Val | undefined;
    if (call) {
      const e = parseExpr(call, -1);
      if (e.t !== 'call') throw new PseudoError('呼び出しの形が正しくありません');
      value = invoke(e.n, e.args.map((a) => ev(a, -1)), -1);
    } else if (prog.main) value = invoke(prog.main.name, [], -1);
    if (record) steps.push({ line: -1, frames: Object.keys(G).length ? [{ fn: '大域', vars: Object.fromEntries(Object.entries(G).map(([k, v]) => [k, clone(v)])) }] : [], out: [...out], calls });
    return { value, steps, out, count };
  } catch (e) {
    if (e instanceof PseudoError) return { value: undefined, steps, out, count, error: `${e.line >= 0 ? `${e.line + 1}行目：` : last >= 0 ? `${last + 1}行目：` : ''}${e.message}` };
    throw e;
  }
}
