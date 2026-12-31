import { run, show, type RunResult, type Val } from '../../engine/pseudo';

/** 擬似言語のトレース。指定した行を実行する直前/直後の変数の値を、プレイヤーが予想する。 */
export interface TraceLevel { title: string; story: string; code: string; call: string; watch: string; asks: number; hint: string[] }
export const TRACE_LEVELS: Record<number, TraceLevel> = {
  1: { title: '合計を求める', story: 'sum がどう増えるかを読み取る。', watch: 'sum', asks: 4, call: 'total(4)', code: `○整数型: total(整数型: n)
  整数型: i, sum ← 0
  for (i を 1 から n まで 1 ずつ増やす)
    sum ← sum ＋ i
  endfor
  return sum`, hint: ['sum ← sum ＋ i は「今のsumにiを足して、sumに入れ直す」という意味です。'] },
  3: { title: '最大値を探す', story: 'max が入れ替わる瞬間を見つける。', watch: 'max', asks: 3, call: 'findMax({3, 8, 5, 9, 2})', code: `○整数型: findMax(整数型の配列: data)
  整数型: i, max ← data[1]
  for (i を 2 から dataの要素数 まで 1 ずつ増やす)
    if (data[i] ＞ max)
      max ← data[i]
    endif
  endfor
  return max`, hint: ['比べているのは data[i] と、今の max です。', '条件が成り立たないときは、max は変わりません。'] },
  5: { title: 'ふるい分け', story: '配列が並び替わる途中を読み取る。', watch: 'a', asks: 4, call: 'sortUp({4, 1, 3})', code: `○整数型の配列: sortUp(整数型の配列: a)
  整数型: i, j, tmp
  for (i を aの要素数 から 2 まで 1 ずつ減らす)
    for (j を 1 から i － 1 まで 1 ずつ増やす)
      if (a[j] ＞ a[j ＋ 1])
        tmp ← a[j]
        a[j] ← a[j ＋ 1]
        a[j ＋ 1] ← tmp
      endif
    endfor
  endfor
  return a`, hint: ['1行ずつ、配列のどこが書き換わるかを見ましょう。', 'a[j] ← a[j＋1] の直後は、同じ値が2つ並びます。'] },
  7: { title: '自分を呼ぶ関数', story: '呼び出しが積み重なり、戻りながら計算する。', watch: 'r', asks: 4, call: 'fact(4)', code: `○整数型: fact(整数型: n)
  整数型: r ← 1
  if (n ＞ 1)
    r ← n × fact(n － 1)
  endif
  return r`, hint: ['fact(4)の計算は、fact(3)が終わるまで待たされます。', 'fact(1)＝1 から順に、2倍、3倍、4倍していきます。'] },
};
export interface Ask { step: number; line: number; answer: string; options: string[] }
const val = (r: RunResult, i: number, name: string): Val | undefined => { const fs = r.steps[i]?.frames; const f = fs?.[fs.length - 1]; return f?.vars[name]; };

/** watch の値が変わる場面を選び、直後の値を問う。選択肢は、実際に登場する値と近い値から作る。 */
export function buildTrace(l: TraceLevel) {
  const r = run(l.code, l.call);
  const all: Ask[] = [];
  const assign = l.code.split('\n').map((s) => new RegExp(`^\\s*${l.watch}(\\[.*?\\])?\\s*←`).test(s));
  for (let i = 0; i < r.steps.length - 1; i++) {
    const s = r.steps[i];
    if (s.line < 0 || !assign[s.line]) continue;
    // 再帰で呼び出しが挟まるときは、同じ深さに戻った最初の場面を見る
    const depth = s.frames.length; let j = i + 1;
    while (j < r.steps.length - 1 && r.steps[j].frames.length > depth) j++;
    const after = val(r, j, l.watch), before = val(r, i, l.watch);
    if (after === undefined) continue;
    all.push({ step: j, line: s.line, answer: show(after), options: [show(before)] });
  }
  const pickN = all.sort((a, b) => a.step - b.step).slice(0, l.asks);
  for (const a of pickN) {
    const o = new Set([a.answer, ...a.options.filter((x) => x !== '未定義')]);
    for (const b of all) if (o.size < 4) o.add(b.answer);
    if (!a.answer.startsWith('{')) for (let k = 1; o.size < 4; k++) o.add(String(Number(a.answer) + k));
    a.options = [...o].sort((x, y) => x.localeCompare(y, 'ja', { numeric: true }));
  }
  return { result: r, asks: pickN };
}
