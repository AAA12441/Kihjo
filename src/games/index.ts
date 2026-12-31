import { lazy, type ComponentType, type LazyExoticComponent } from 'react';
import type { AreaId } from '../data/types';
import type { MiniProps } from './ui/mini';

export interface GameDef { name: string; area: AreaId; about: string; levels: [number, string][]; C: LazyExoticComponent<ComponentType<MiniProps>> }
/** ミニゲームの一覧。必要になったときだけ読み込む */
export const GAMES: Record<string, GameDef> = {
  bits: { name: 'ビットスイッチ', area: 'binary', about: '8個のスイッチで数を作る', levels: [[1, '重みを足す'], [3, '16進数'], [5, '補数とシフト'], [6, '認証の門'], [7, '小数'], [0, '早打ち（毎回変わる）']], C: lazy(() => import('./ui/Bits')) },
  circuit: { name: '論理回路の組み立て', area: 'logic', about: 'ゲートをつないで電力を届ける', levels: [[1, '両方の鍵'], [3, '双子の水門'], [5, '加算器'], [6, '多数決'], [7, 'NANDだけのOR']], C: lazy(() => import('./ui/CircuitGame')) },
  cpu: { name: 'CPU製造ライン', area: 'cpu', about: '命令を並べて計算させる', levels: [[1, '足し算'], [4, '5倍にする'], [6, '入れ替え']], C: lazy(() => import('./ui/CpuGame')) },
  cache: { name: '置換えの棚', area: 'cpu', about: 'どれを追い出すかを決める', levels: [[2, 'FIFO'], [5, 'LRU'], [0, '混合（毎回変わる）']], C: lazy(() => import('./ui/CacheGame')) },
  robot: { name: 'ロボット操縦', area: 'algo', about: '命令ブロックで旗まで動かす', levels: [[1, '順番に'], [2, 'くり返し'], [3, 'かたまり'], [4, '条件つきくり返し'], [5, '分岐'], [8, '関数と再帰']], C: lazy(() => import('./ui/RobotGame')) },
  trace: { name: '変数トレース', area: 'algo', about: '1行ずつ動かして変数を読む', levels: [[1, '合計'], [3, '最大値'], [5, '整列'], [7, '再帰'], [9, 'スタック'], [10, 'キュー'], [11, '二分探索'], [12, '木構造']], C: lazy(() => import('./ui/TraceGame')) },
  net: { name: 'ネットワーク配線', area: 'network', about: 'つないで、設定して、届ける', levels: [[1, 'はじめての配達'], [2, 'DHCP'], [3, 'ルータ越え'], [4, 'DNS'], [5, 'サブネット'], [6, 'ファイアウォール']], C: lazy(() => import('./ui/NetGame')) },
  sql: { name: 'SQL捜査', area: 'database', about: '問い合わせで事件を追う', levels: [[1, 'SELECTとWHERE'], [2, 'NULL'], [3, '並べ替え'], [4, 'JOIN'], [5, '正規化'], [6, '集計'], [7, '副問合せ'], [8, 'トランザクション']], C: lazy(() => import('./ui/SqlGame')) },
  guard: { name: '要塞の守備', area: 'security', about: '見抜いて、備えて、対応する', levels: [[1, 'あやしい便り'], [2, '対策の配備'], [3, '事故対応'], [4, '巧妙な便り'], [5, '電子署名']], C: lazy(() => import('./ui/GuardGame')) },
  bughunt: { name: '検品台', area: 'dev', about: '少ない入力で不良を見つける', levels: [[1, '境界値'], [3, '条件の組合せ'], [5, 'うるう年'], [6, '一発検品']], C: lazy(() => import('./ui/BugGame')) },
  project: { name: '工程の指揮', area: 'project', about: '最長の道を読み、人を配る', levels: [[1, 'クリティカルパス'], [2, '橋の工事'], [3, '入り組んだ工程'], [4, '短納期の依頼']], C: lazy(() => import('./ui/ProjectGame')) },
  ops: { name: '運用センター', area: 'service', about: '依頼をさばき、止まらない設備を作る', levels: [[1, '仕分け'], [2, '稼働率95%'], [3, '優先度'], [4, '稼働率99.9%']], C: lazy(() => import('./ui/OpsGame')) },
  biz: { name: '会社経営', area: 'strategy', about: '値段と仕入れで黒字にする', levels: [[1, '損益分岐点'], [2, '四つの季節'], [3, '固定費と変動費'], [4, '不況の年']], C: lazy(() => import('./ui/BizGame')) },
};
