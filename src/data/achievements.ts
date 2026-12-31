import type { Save } from '../store/schema';
import { AREAS } from './areas';

export interface Achievement { id: string; name: string; desc: string; title?: string; coin: number; secret?: boolean; goal: number; value: (s: Save) => number }
const correct = (s: Save) => s.stats.correct;
const cleared = (s: Save, a: string) => (s.stages[`${a}-7`]?.clears ? 1 : 0);
export const ACHIEVEMENTS: Achievement[] = [
  { id: 'a_first', name: '最初の灯', desc: 'はじめてステージをクリアする', title: '新人エンジニア', coin: 20, goal: 1, value: (s) => Object.keys(s.stages).length },
  { id: 'a_c50', name: '手が覚えてきた', desc: '累計50問に正解する', coin: 60, goal: 50, value: correct },
  { id: 'a_c200', name: '現場の頼り', desc: '累計200問に正解する', title: '頼れるエンジニア', coin: 150, goal: 200, value: correct },
  { id: 'a_c600', name: '歩く仕様書', desc: '累計600問に正解する', title: '歩く仕様書', coin: 400, goal: 600, value: correct },
  { id: 'a_combo10', name: '途切れない集中', desc: '10問続けて正解する', title: '集中の人', coin: 80, goal: 10, value: (s) => s.stats.bestCombo },
  { id: 'a_streak3', name: '三日坊主を越えて', desc: '3日続けて遊ぶ', coin: 60, goal: 3, value: (s) => s.streak.best },
  { id: 'a_streak14', name: '習慣の力', desc: '14日続けて遊ぶ', title: '毎日の人', coin: 250, goal: 14, value: (s) => s.streak.best },
  { id: 'a_review30', name: '再発防止', desc: '復習で30問に正解する', title: '再発防止担当', coin: 120, goal: 30, value: (s) => s.stats.reviewCorrect },
  { id: 'a_master20', name: '長期記憶', desc: '20問を30日間隔まで定着させる', title: '忘れない人', coin: 300, goal: 20, value: (s) => Object.values(s.srs).filter((x) => x.box >= 5).length },
  { id: 'a_nohint', name: '自力突破', desc: 'ヒントなしでボスを倒す', coin: 100, goal: 1, value: (s) => s.stats.cleanBoss },
  { id: 'a_mini20', name: '修理職人', desc: 'ミニゲームを20回解く', title: '修理職人', coin: 150, goal: 20, value: (s) => s.stats.miniClears },
  { id: 'a_dive1', name: '深層から帰還', desc: '深層ダイブを踏破する', title: '深層ダイバー', coin: 150, goal: 1, value: (s) => s.stats.diveClears },
  { id: 'a_dive10', name: '深層の常連', desc: '深層ダイブを10回踏破する', coin: 400, goal: 10, value: (s) => s.stats.diveClears },
  { id: 'a_exam', name: '本番のにおい', desc: '模擬試験を最後まで受ける', coin: 100, goal: 1, value: (s) => s.exams.length },
  { id: 'a_exam8', name: '合格圏の手ざわり', desc: '20問以上の模擬試験で正答率80%以上を取る', title: '合格圏', coin: 400, goal: 1, value: (s) => (s.exams.some((e) => e.total >= 20 && e.correct / e.total >= 0.8) ? 1 : 0) },
  { id: 'a_terms', name: '言葉を集める', desc: '用語を60語ひらく', title: '言葉の収集家', coin: 120, goal: 60, value: (s) => s.seenTerms.length },
  { id: 'a_foes', name: '障害カタログ', desc: '20種類の障害を修復する', coin: 200, goal: 20, value: (s) => Object.keys(s.foes).length },
  { id: 'a_half', name: '世界の半分', desc: '6つのエリアを復旧する', title: '復旧隊長', coin: 300, goal: 6, value: (s) => AREAS.reduce((n, a) => n + cleared(s, a.id), 0) },
  { id: 'a_world', name: '世界を任された人', desc: 'すべてのエリアを復旧する', title: '世界の管理者', coin: 1000, goal: 12, value: (s) => AREAS.reduce((n, a) => n + cleared(s, a.id), 0) },
  { id: 'a_hidden', name: '隠し扉の鍵', desc: '隠しステージを3つクリアする', title: '探検家', coin: 200, secret: true, goal: 3, value: (s) => Object.keys(s.stages).filter((k) => k.endsWith('-x')).length },
  { id: 'a_revive', name: '何度でも再起動', desc: 'バトル中に再起動して、それでも勝つ', title: 'あきらめない人', coin: 80, secret: true, goal: 1, value: (s) => s.stats.comebacks },
];
/** エリアクリアで得る称号 */
export const areaTitle = (id: string) => ({ binary: '灯台の友', logic: '神殿の技師', cpu: '炉の番人', algo: '迷宮を抜けた者', network: '島々の配達人', database: '記録の探偵', security: '要塞の守り手', dev: '工房の職人', project: '王国の進行役', service: '夜明けの当直', strategy: '黒字の立役者', final: 'ルートの継承者' } as Record<string, string>)[id];
