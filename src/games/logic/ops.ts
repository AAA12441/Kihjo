export type Cat = 'incident' | 'problem' | 'change' | 'request';
export const CATS: { id: Cat; name: string; note: string }[] = [
  { id: 'incident', name: 'インシデント管理', note: 'いま使えないものを、早く元に戻す' }, { id: 'problem', name: '問題管理', note: '根本原因を調べ、再発を防ぐ' },
  { id: 'change', name: '変更管理', note: '影響を評価して、安全に変える' }, { id: 'request', name: 'サービス要求', note: '手順の決まった、日常の依頼に応える' },
];
export interface Ticket { t: string; cat: Cat; pr: 1 | 2 | 3; why: string; scale: string }
export const TICKETS: Record<number, Ticket[]> = {
  1: [
    { t: '「信号機の画面が真っ暗です。すぐに直してください」', cat: 'incident', pr: 1, scale: '交差点1か所・今すぐ', why: '使えなくなったものを、まず元に戻す仕事です。' },
    { t: '「毎週月曜に同じサーバが止まる。理由を調べてほしい」', cat: 'problem', pr: 2, scale: '毎週くり返し', why: '繰り返す障害の根本原因を調べる仕事です。' },
    { t: '「新しく入った人の、利用者IDを作ってください」', cat: 'request', pr: 3, scale: '1人・来週まで', why: '手順の決まった、日常的な依頼です。' },
    { t: '「給水システムを、新しい版に入れ替えたい」', cat: 'change', pr: 2, scale: '市全体・来月', why: '本番の環境を変えるので、影響の評価と承認が必要です。' },
    { t: '「共有フォルダが開けず、10人が作業できません」', cat: 'incident', pr: 1, scale: '10人・今すぐ', why: 'まず使える状態に戻します。原因の究明はその後です。' },
  ],
  3: [
    { t: '「市民病院の受付システムが止まりました」', cat: 'incident', pr: 1, scale: '病院全体・今すぐ', why: '影響が大きく、急ぐもの。最優先で復旧します。' },
    { t: '「私のパソコンの壁紙が変わりません」', cat: 'incident', pr: 3, scale: '1人・急がない', why: '不具合ですが、影響も緊急度も小さいので、後に回せます。' },
    { t: '「先月から3回続いた停電の、共通の原因を突き止めたい」', cat: 'problem', pr: 2, scale: '市の一部・再発のおそれ', why: '復旧は済んでいます。原因を調べて、再発を防ぐ仕事です。' },
    { t: '「パスワードを忘れたので、再設定してください」', cat: 'request', pr: 3, scale: '1人・手順あり', why: '手順の決まった依頼です。' },
    { t: '「決済サーバの設定を変えて、上限額を上げたい」', cat: 'change', pr: 2, scale: '市全体・来週', why: '影響の範囲が広い変更です。評価と承認、切戻しの準備が必要です。' },
    { t: '「駅の改札が全部開かなくなりました」', cat: 'incident', pr: 1, scale: '駅の利用者全員・今すぐ', why: '影響も緊急度も最大です。' },
  ],
};
/** 稼働率ビルダー。各段の台数（1〜3）を選び、直列×並列の稼働率を目標まで上げる。 */
export interface AvLevel { title: string; story: string; goal: number; budget: number; parts: { name: string; a: number; cost: number }[]; hint: string[] }
export const AV_LEVELS: Record<number, AvLevel> = {
  2: { title: '予備の発電機', story: '電気が市街に届くまでの3段の設備。どこに予備を置けば、稼働率95%を超えるだろう。', goal: 0.95, budget: 10, parts: [{ name: '発電機', a: 0.9, cost: 2 }, { name: '変電所', a: 0.99, cost: 3 }, { name: '送電線', a: 0.98, cost: 2 }], hint: ['いちばん弱い段が、全体の足を引っ張ります。', '稼働率0.9の発電機を2台にすると、1−0.1×0.1＝0.99になります。'] },
  4: { title: '99.9%の夜', story: '病院の区画には99.9%が必要だ。1年で止まってよいのは、約8時間46分まで。', goal: 0.999, budget: 17, parts: [{ name: '発電機', a: 0.95, cost: 2 }, { name: '変電所', a: 0.98, cost: 3 }, { name: '送電線', a: 0.99, cost: 2 }], hint: ['1段でも99.9%を下回ると、全体は届きません。', '発電機は2台でも0.9975。3台必要です。', '発電機3台、変電所2台で、送電線の台数を考えましょう。'] },
};
export const avail = (l: AvLevel, n: number[]) => l.parts.reduce((p, x, i) => p * (1 - (1 - x.a) ** n[i]), 1);
export const avCost = (l: AvLevel, n: number[]) => l.parts.reduce((p, x, i) => p + x.cost * n[i], 0);
