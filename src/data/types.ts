export type AreaId = 'binary' | 'logic' | 'cpu' | 'algo' | 'network' | 'database' | 'security' | 'dev' | 'project' | 'service' | 'strategy' | 'final';
export type QArea = Exclude<AreaId, 'final'>;
/** 1入門 2初級 3中級 4上級 5試験レベル 6チャレンジ */
export type Difficulty = 1 | 2 | 3 | 4 | 5 | 6;
export const DIFF_NAMES = ['', '入門', '初級', '中級', '上級', '試験レベル', 'チャレンジ'];

export interface Choice { t: string; why: string }
export interface Question {
  id: string;
  area: QArea;
  /** 小分類（concepts.ts のキー）。初心者向け解説・たとえ・図・試験の注意点を共有する */
  concept: string;
  subject: 'A' | 'B';
  goal: string;
  diff: Difficulty;
  format: 'term' | 'calc' | 'text' | 'trace' | 'blank' | 'long';
  q: string;
  /** 科目Bの擬似言語プログラムや表などの等幅ブロック */
  code?: string;
  choices: Choice[];
  answer: number;
  explain: string;
  steps?: string[];
  hints: string[];
  terms: string[];
  tags: string[];
  source: string;
  verified: 'program' | 'review';
  keepOrder?: boolean;
  /** 自動生成問題の種類名 */
  generated?: string;
}
export interface Concept { area: QArea; name: string; easy: string; analogy: string; exam: string; fig?: string }
export interface Term { t: string; area: QArea; d: string; alias?: string[] }

export type StageKind = 'tutorial' | 'mini' | 'battle' | 'chest' | 'mid' | 'boss' | 'hidden';
export interface Stage {
  id: string; area: AreaId; index: number; kind: StageKind; name: string; note: string;
  mini?: { game: string; level: number };
  enemy?: string; maxDiff?: Difficulty; minDiff?: Difficulty;
}
