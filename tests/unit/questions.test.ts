import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { run, show } from '../../src/engine/pseudo';
import { CONCEPTS } from '../../src/data/concepts';
import { TERM_BY } from '../../src/data/terms';

interface Raw { id: string; area: string; concept: string; subject: string; q: string; code?: string; choices: { t: string; why: string }[]; answer: number; hints: string[]; terms: string[]; check?: string; verified: string; explain: string; goal: string; diff: number; format: string; exec?: { call?: string; out?: string; value?: string; fills?: string[][]; tests?: [string, string][] } }
const dir = new URL('../../src/data/questions/', import.meta.url);
const all: Raw[] = fs.readdirSync(dir).flatMap((f) => JSON.parse(fs.readFileSync(new URL(f, dir), 'utf8')));
export const fill = (code: string, f: string[]) => f.reduce((s, x, i) => s.replaceAll(`【${'ａｂｃ'[i]}】`, x), code);
const outcome = (code: string, call: string) => { const r = run(code, call, { record: false, maxSteps: 3000 }); return r.error ? `ERR ${r.error}` : show(r.value); };

describe('問題データ', () => {
  it('目標数を満たし、IDが重複しない', () => {
    expect(all.filter((q) => q.subject === 'A').length).toBeGreaterThanOrEqual(200);
    expect(all.filter((q) => q.subject === 'B').length).toBeGreaterThanOrEqual(30);
    expect(new Set(all.map((q) => q.id)).size).toBe(all.length);
    expect(new Set(all.map((q) => q.q + (q.code ?? ''))).size).toBe(all.length);
  });
  it.each(all.map((q) => [q.id, q] as const))('%s の構造が正しい', (_id, q) => {
    expect(q.choices.length).toBeGreaterThanOrEqual(4);
    expect(new Set(q.choices.map((c) => c.t)).size).toBe(q.choices.length);
    expect(q.answer).toBeGreaterThanOrEqual(0);
    expect(q.answer).toBeLessThan(q.choices.length);
    for (const c of q.choices) expect(c.why.length).toBeGreaterThan(4);
    expect(q.hints.length).toBeGreaterThanOrEqual(2);
    expect(q.explain && q.goal && q.q).toBeTruthy();
    expect(CONCEPTS[q.concept], q.concept).toBeTruthy();
    expect(q.diff).toBeGreaterThanOrEqual(1); expect(q.diff).toBeLessThanOrEqual(6);
    for (const t of q.terms) expect(TERM_BY[t], `用語集にない: ${t}`).toBeTruthy();
    if (q.verified === 'program') expect(q.check || q.exec).toBeTruthy();
  });
  it.each(all.filter((q) => q.check).map((q) => [q.id, q] as const))('%s の計算が合う', (_id, q) => {
    expect(new Function(`return (${q.check})`)()).toBe(true);
  });
  it.each(all.filter((q) => q.format === 'trace').map((q) => [q.id, q] as const))('%s のトレース結果が正解と一致', (_id, q) => {
    const r = run(q.code!, q.exec!.call);
    expect(r.error).toBeUndefined();
    const got = q.exec!.out !== undefined ? r.out.join('、') : show(r.value);
    expect(got).toBe(q.exec!.out ?? q.exec!.value);
    expect(q.choices[q.answer].t).toBe(got);
  });
  it.each(all.filter((q) => q.format === 'blank').map((q) => [q.id, q] as const))('%s の空欄は正解だけが全テストを通る', (_id, q) => {
    q.exec!.fills!.forEach((f, i) => {
      const code = fill(q.code!, f);
      const ok = q.exec!.tests!.every(([call, want]) => outcome(code, call) === want);
      expect(ok, `選択肢${i + 1} ${f.join(' / ')} → ${q.exec!.tests!.map(([c]) => outcome(code, c)).join(' | ')}`).toBe(i === q.answer);
    });
  });
});
