import { describe, expect, it } from 'vitest';
import { MEMO_MAX, cleanMemos, eraseAt, type Stroke } from '../../src/engine/memo';
import { loadSave, newSave } from '../../src/store/schema';

describe('手書きメモ', () => {
  const a: Stroke = { c: 0, p: [0, 0, 100, 0] }, b: Stroke = { c: 1, p: [500, 500] };
  it('触れた線だけを消し、外れたら元のまま', () => { expect(eraseAt([a, b], 50, 10, 20)).toEqual([b]); expect(eraseAt([a, b], 505, 505, 20)).toEqual([a]); const s = [a, b]; expect(eraseAt(s, 300, 300, 20)).toBe(s); });
  it('書き出して読み込むと同じ内容に戻る', () => { const s = newSave('旅', 0); s.memos = [{ id: 1, s: [a, b], t: '補数' }]; expect(loadSave(JSON.parse(JSON.stringify(s))).memos).toEqual(s.memos); });
  it('メモのない古いセーブを移行する', () => { const s = newSave('旧', 0) as unknown as Record<string, unknown>; delete s.memos; s.version = 3; expect(loadSave(s).memos).toEqual([]); });
  it('壊れた線・多すぎる内容を取り除く', () => {
    expect(cleanMemos('x')).toEqual([]);
    expect(cleanMemos([null, { s: [{ c: 9, p: [-5, 9999] }, { p: [1] }, { p: ['a', 1] }, 3], t: 5 }])).toEqual([{ id: 1, s: [{ c: 0, p: [0, 1500] }], t: '' }]);
    expect(cleanMemos(Array(50).fill({ s: [], t: 'あ'.repeat(5000) }))).toHaveLength(MEMO_MAX.pages);
    expect(cleanMemos([{ s: [{ c: 0, p: Array(MEMO_MAX.points * 2 + 2).fill(1) }], t: '' }])[0].s).toEqual([]);
  });
});
