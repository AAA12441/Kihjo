export interface Task { id: string; name: string; days: number; pre: string[] }
export interface CpLevel { title: string; story: string; tasks: Task[]; hint: string[] }
export const CP_LEVELS: Record<number, CpLevel> = {
  1: { title: '測量の道', story: '橋の工事の計画。全体の長さを決めている作業を、すべて選ぶ。', tasks: [{ id: 'A', name: '測量', days: 2, pre: [] }, { id: 'B', name: '石を運ぶ', days: 5, pre: ['A'] }, { id: 'C', name: '木を切る', days: 3, pre: ['A'] }, { id: 'D', name: '組み立て', days: 4, pre: ['B', 'C'] }], hint: ['始めから終わりまでの道は、A→B→DとA→C→Dの2つです。', '日数の合計は11日と9日。長いほうを選びます。'] },
  3: { title: '入り組んだ工程', story: '合流の多い工程図。それぞれの合流点で「遅いほう」を見きわめる。', tasks: [{ id: 'A', name: '設計', days: 3, pre: [] }, { id: 'B', name: '資材の手配', days: 6, pre: [] }, { id: 'C', name: '基礎工事', days: 5, pre: ['A'] }, { id: 'D', name: '足場', days: 2, pre: ['A'] }, { id: 'E', name: '柱', days: 4, pre: ['B', 'D'] }, { id: 'F', name: '屋根', days: 3, pre: ['C', 'E'] }, { id: 'G', name: '検査', days: 2, pre: ['F'] }], hint: ['Eは、B（6日目に終わる）とD（5日目に終わる）の遅いほうを待ちます。', 'Fは、C（8日目）とE（10日目）の遅いほうを待ちます。', 'B→E→F→Gの15日が最長です。'] },
};
export function cpm(tasks: Task[]) {
  const es: Record<string, number> = {}, ef: Record<string, number> = {};
  const go = (id: string): number => { if (id in ef) return ef[id]; const t = tasks.find((x) => x.id === id)!; es[id] = Math.max(0, ...t.pre.map(go)); return (ef[id] = es[id] + t.days); };
  tasks.forEach((t) => go(t.id));
  const total = Math.max(...Object.values(ef)), lf: Record<string, number> = {};
  const back = (id: string): number => { if (id in lf) return lf[id]; const next = tasks.filter((t) => t.pre.includes(id)); return (lf[id] = next.length ? Math.min(...next.map((n) => back(n.id) - n.days)) : total); };
  tasks.forEach((t) => back(t.id));
  const slack = Object.fromEntries(tasks.map((t) => [t.id, lf[t.id] - ef[t.id]]));
  return { es, ef, slack, total, critical: tasks.filter((t) => slack[t.id] === 0).map((t) => t.id) };
}

/** 週ごとに人を割り当てるプロジェクト運営。作業量は人週。 */
export interface PjTask { id: string; name: string; work: number; pre: string[]; cap: number }
export interface PjEvent { week: number; text: string; choices: { t: string; cost?: number; qual?: number; add?: number; note: string }[] }
export interface PjLevel { title: string; story: string; tasks: PjTask[]; people: number; maxPeople: number; weeks: number; budget: number; quality: number; wage: number; events: PjEvent[]; hint: string[] }
export const PJ_LEVELS: Record<number, PjLevel> = {
  2: { title: '橋を架けろ', story: '9週で橋を完成させる。毎週、だれをどの作業につけるかを決めよう。', people: 4, maxPeople: 6, weeks: 9, budget: 400, quality: 60, wage: 8,
    tasks: [{ id: 'A', name: '設計', work: 4, pre: [], cap: 2 }, { id: 'B', name: '基礎', work: 6, pre: ['A'], cap: 3 }, { id: 'C', name: '資材', work: 3, pre: ['A'], cap: 3 }, { id: 'D', name: '組立', work: 6, pre: ['B', 'C'], cap: 4 }, { id: 'T', name: '検査', work: 2, pre: ['D'], cap: 2 }],
    events: [{ week: 3, text: '雨で足場がゆるんでいる。どうする？', choices: [{ t: '費用20をかけて補強する', cost: 20, qual: 5, note: 'リスクを低減した。品質も保たれる。' }, { t: 'そのまま続ける', qual: -15, note: '手抜きが見つかり、品質が下がった。' }] }, { week: 5, text: '依頼主から「飾り彫りも追加して」と頼まれた。', choices: [{ t: '影響を伝え、次の計画に回してもらう', note: '変更管理の手順で合意できた。' }, { t: '費用も期間も変えずに引き受ける', add: 3, note: 'スコープが膨らみ、組立の作業が3人週増えた。' }] }],
    hint: ['設計が終わらないと、基礎も資材も始められません。', '基礎のほうが作業量が多いので、多めに人をつけます。', '人がいつも手ぶらにならないように、始められる作業を探しましょう。'] },
  4: { title: '短納期の依頼', story: '8週で城壁の修理を終える。人を増やすと、教える手間で最初の週は半分しか働けない。', people: 4, maxPeople: 7, weeks: 8, budget: 480, quality: 70, wage: 8,
    tasks: [{ id: 'A', name: '調査', work: 3, pre: [], cap: 2 }, { id: 'B', name: '石積み', work: 9, pre: ['A'], cap: 4 }, { id: 'C', name: '門の修理', work: 5, pre: ['A'], cap: 2 }, { id: 'D', name: '結界の設置', work: 4, pre: ['B', 'C'], cap: 4 }, { id: 'T', name: '検査', work: 2, pre: ['D'], cap: 2 }],
    events: [{ week: 2, text: '石切り場が1週間休むといううわさがある。', choices: [{ t: '費用25で、別の店にも発注しておく', cost: 25, note: 'うわさは本当だった。備えが効いた。' }, { t: '様子を見る', add: 2, note: '石が届かず、組み直しに2人週かかる。' }] }, { week: 5, text: '検査を省けば間に合う、と言う人がいる。', choices: [{ t: '検査は省かない', qual: 5, note: '品質は守られた。' }, { t: '検査を簡単に済ませる', qual: -25, note: 'あとで不良が見つかり、品質が大きく下がった。' }] }],
    hint: ['早いうちに人を増やすほうが、教える手間を取り戻せます。', '石積みがいちばん作業量の多い作業です。門の修理は一度に2人までなので、調査が終わったらすぐ両方を始めましょう。'] },
};
export interface PjState { week: number; left: Record<string, number>; people: number; rookies: number; cost: number; qual: number; log: string[] }
export const pjStart = (l: PjLevel): PjState => ({ week: 1, left: Object.fromEntries(l.tasks.map((t) => [t.id, t.work])), people: l.people, rookies: 0, cost: 0, qual: 80, log: [] });
export const ready = (l: PjLevel, s: PjState) => l.tasks.filter((t) => s.left[t.id] > 0 && t.pre.every((p) => s.left[p] <= 0));
export function pjStep(l: PjLevel, s: PjState, as: Record<string, number>, hire: number): PjState {
  const rk = hire, left = { ...s.left }, ok = new Set(ready(l, s).map((t) => t.id)); const people = s.people + hire;
  // 新人が割り当てられた分は、その週だけ半分の働き
  let used = 0; for (const t of l.tasks) { const n = Math.min(as[t.id] ?? 0, t.cap); if (!n || !ok.has(t.id)) continue; const vets = Math.max(0, Math.min(n, s.people - used)); used += n; left[t.id] = Math.max(0, left[t.id] - vets - (n - vets) * 0.5); }
  return { ...s, week: s.week + 1, left, people, rookies: rk, cost: s.cost + people * l.wage };
}
export const pjDone = (s: PjState) => Object.values(s.left).every((v) => v <= 0);
/** 始められる作業に、残りの多い順で配る簡単な方針（自動割当と、解けることの検証に使う） */
export function pjAuto(l: PjLevel, s: PjState, people: number) { const as: Record<string, number> = {}; let n = people; const r = ready(l, s).sort((a, b) => s.left[b.id] - s.left[a.id]); for (let more = true; n > 0 && more;) { more = false; for (const t of r) { const c = as[t.id] ?? 0; if (n > 0 && c < t.cap && c < s.left[t.id]) { as[t.id] = c + 1; n--; more = true; } } } return as; }
