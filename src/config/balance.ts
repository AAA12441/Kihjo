/** ゲームバランスの設定。数値を変えるだけで難しさや成長の速さを調整できる。 */
export const BALANCE = {
  /** 復習間隔（日）。箱0=当日 → 箱5=30日後 */
  srsIntervals: [0, 1, 3, 7, 14, 30],
  /** 誤答したときに戻る箱の数 */
  srsLapse: 2,

  /** レベルnからn+1に必要な経験値 = base + step * (n-1) */
  xpBase: 60,
  xpStep: 22,
  maxLevel: 99,

  xp: { correct: 8, perDifficulty: 3, hintPenalty: 0.6, secondTry: 0.4, firstSeenBonus: 4, retry: 1, mini: 25, stageClear: 20, bossClear: 80, exam: 3 },
  coin: { stage: 20, boss: 100, chest: 40, daily: 40, weekly: 150, replayRate: 0.3 },

  battle: {
    heroHp: 40,
    hpPerLevel: 1,
    attack: 9,
    attackPerDifficulty: 3,
    guard: 10,
    repair: 9,
    /** ヒント使用時・2回目正解時の効果倍率 */
    hintRate: 0.75,
    secondTryRate: 0.5,
    comboStep: 0.1,
    comboMax: 0.5,
    weakRate: 1.4,
    reviveRate: 0.6,
    enemy: { mob: { hp: 20, atk: 8 }, mid: { hp: 38, atk: 10 }, boss: { hp: 58, atk: 12 } },
    /** エリア順が1進むごとの敵の強化率 */
    areaScale: 0.025,
  },

  dungeon: { floors: 7, coinPerFloor: 12, xpPerFloor: 10 },
  /** この習熟度(%)で隠しステージが現れる */
  hiddenMastery: 35,
  /** 1日の学習目標（分）の初期値 */
  dailyGoalMin: 10,
  maxLog: 6000,
};
export const xpForLevel = (lv: number) => BALANCE.xpBase + BALANCE.xpStep * (lv - 1);
export function levelFromXp(xp: number) {
  let lv = 1, rest = Math.max(0, Math.floor(xp));
  while (lv < BALANCE.maxLevel && rest >= xpForLevel(lv)) { rest -= xpForLevel(lv); lv++; }
  return { level: lv, into: rest, need: xpForLevel(lv) };
}
