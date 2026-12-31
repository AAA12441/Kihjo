/** データベース図書館の事件簿。問い合わせの判定は、模範解答と結果の表を比べて行う。 */
export const SCHEMA_SQL = `
CREATE TABLE 会員(会員番号 INTEGER PRIMARY KEY, 氏名 TEXT, 区分 TEXT);
CREATE TABLE 本(本番号 INTEGER PRIMARY KEY, 題名 TEXT, 棚 TEXT, 冊数 INTEGER);
CREATE TABLE 貸出(貸出番号 INTEGER PRIMARY KEY, 会員番号 INTEGER REFERENCES 会員(会員番号), 本番号 INTEGER REFERENCES 本(本番号), 貸出日 TEXT, 返却日 TEXT);
CREATE TABLE 蔵書数(棚 TEXT PRIMARY KEY, 数 INTEGER);
INSERT INTO 会員 VALUES (1,'ミナト','配達'),(2,'ガロン','工場'),(3,'ノア','神殿'),(4,'クロウ','退職'),(5,'リカ','迷宮');
INSERT INTO 本 VALUES (10,'星図','A',3),(11,'歯車論','B',2),(12,'復旧の書','禁',1),(13,'航海記','A',5),(14,'薬草帖','C',1),(15,'設計者の日記','禁',1);
INSERT INTO 貸出 VALUES (101,1,13,'06-01','06-08'),(102,2,11,'06-03','06-10'),(103,4,12,'06-05',NULL),(104,3,10,'06-06','06-12'),(105,4,15,'06-07',NULL),(106,4,14,'06-09','06-10'),(107,1,10,'06-11',NULL),(108,5,11,'06-12','06-20');
INSERT INTO 蔵書数 VALUES ('A',8),('禁',2);`;
export const TABLES: { name: string; cols: string[]; note: string }[] = [
  { name: '会員', cols: ['会員番号', '氏名', '区分'], note: '主キー：会員番号' },
  { name: '本', cols: ['本番号', '題名', '棚', '冊数'], note: '主キー：本番号' },
  { name: '貸出', cols: ['貸出番号', '会員番号', '本番号', '貸出日', '返却日'], note: '主キー：貸出番号／外部キー：会員番号・本番号。返却日がNULLなら未返却' },
];
export interface SqlMission { ask: string; answer: string; tokens: string[]; extra: string[]; ordered?: boolean; found: string; hint: string[]; probe?: string }
export interface NormMission { ask: string; tables: { name: string; key: string }[]; cols: { c: string; t: number }[]; found: string; hint: string[] }
export interface SqlLevel { title: string; story: string; kind: 'query' | 'normalize' | 'tx'; missions?: SqlMission[]; norm?: NormMission }
export const SQL_LEVELS: Record<number, SqlLevel> = {
  1: { title: '貸出カウンター', story: '「復旧の書」が棚から消えた。まずは蔵書の表を調べよう。', kind: 'query', missions: [
    { ask: '「本」の表から、すべての本の題名を取り出す。', answer: 'SELECT 題名 FROM 本', tokens: ['SELECT', '題名', 'FROM', '本'], extra: ['WHERE', '会員'], found: '「復旧の書」は、確かに蔵書に登録されている。', hint: ['「何を」がSELECT、「どこから」がFROMです。', 'SELECT 題名 FROM 本'] },
    { ask: '棚が「禁」の本の、題名を取り出す。', answer: "SELECT 題名 FROM 本 WHERE 棚 = '禁'", tokens: ['SELECT', '題名', 'FROM', '本', 'WHERE', '棚', '=', "'禁'"], extra: ['ORDER BY', "'A'"], found: '禁書の棚には「復旧の書」と「設計者の日記」がある。', hint: ['行の条件はWHEREに書きます。', '条件は 棚 = \'禁\' です。'] }] },
  2: { title: '返却されない本', story: 'まだ戻っていない貸出を探す。', kind: 'query', missions: [
    { ask: '「貸出」の表から、返却日が入っていない（NULLの）行の貸出番号と会員番号を取り出す。', answer: 'SELECT 貸出番号 , 会員番号 FROM 貸出 WHERE 返却日 IS NULL', tokens: ['SELECT', '貸出番号', ',', '会員番号', 'FROM', '貸出', 'WHERE', '返却日', 'IS NULL'], extra: ['= NULL', "= ''"], found: '未返却は3件。会員番号4が2件ある。', hint: ['NULLは「値がない」印なので、等号では比べられません。', '返却日 IS NULL と書きます。'] }] },
  3: { title: '日付の足あと', story: '貸出を、新しい順に並べる。', kind: 'query', missions: [
    { ask: '「貸出」の表から、貸出番号と貸出日を、貸出日の新しい順に取り出す。', answer: 'SELECT 貸出番号 , 貸出日 FROM 貸出 ORDER BY 貸出日 DESC', tokens: ['SELECT', '貸出番号', ',', '貸出日', 'FROM', '貸出', 'ORDER BY', '貸出日', 'DESC'], extra: ['ASC', 'GROUP BY'], ordered: true, found: '事件の前後に、貸出が集中している。', hint: ['並べ替えはORDER BYです。', '新しい順（大きい順）はDESCです。'] }] },
  4: { title: '二冊の台帳', story: '貸出の表には番号しかない。題名を知るには、本の表とつなぐ必要がある。', kind: 'query', missions: [
    { ask: '貸出と本を本番号でつなぎ、未返却の本の題名を取り出す。', answer: 'SELECT 題名 FROM 貸出 JOIN 本 ON 貸出.本番号 = 本.本番号 WHERE 返却日 IS NULL', tokens: ['SELECT', '題名', 'FROM', '貸出', 'JOIN', '本', 'ON', '貸出.本番号', '=', '本.本番号', 'WHERE', '返却日', 'IS NULL'], extra: ['GROUP BY', '貸出.会員番号'], found: '戻っていないのは「復旧の書」「設計者の日記」「星図」。', hint: ['JOINで表をつなぎ、ONに「どの列どうしが同じか」を書きます。', 'ON 貸出.本番号 = 本.本番号 です。'] },
    { ask: '貸出と会員をつなぎ、本番号12（復旧の書）を借りた会員の氏名を取り出す。', answer: 'SELECT 氏名 FROM 貸出 JOIN 会員 ON 貸出.会員番号 = 会員.会員番号 WHERE 本番号 = 12', tokens: ['SELECT', '氏名', 'FROM', '貸出', 'JOIN', '会員', 'ON', '貸出.会員番号', '=', '会員.会員番号', 'WHERE', '本番号', '=', '12'], extra: ['4', 'ORDER BY'], found: '借りたのは「クロウ」。……退職したはずの職員だ。', hint: ['今度は会員の表とつなぎます。', '条件は 本番号 = 12 です。'] }] },
  5: { title: '台帳の整理', story: '1枚の大きな表に、同じ事実が何度も書かれている。第3正規形になるように、列を振り分けよう。', kind: 'normalize', norm: { ask: '（貸出番号・貸出日・会員番号・氏名・本番号・題名・棚）を、3つの表に分ける。貸出表には、つなぐための番号を残す。', tables: [{ name: '貸出', key: '貸出番号' }, { name: '会員', key: '会員番号' }, { name: '本', key: '本番号' }], cols: [{ c: '貸出日', t: 0 }, { c: '借りた会員番号', t: 0 }, { c: '氏名', t: 1 }, { c: '借りた本番号', t: 0 }, { c: '題名', t: 2 }, { c: '棚', t: 2 }], found: '氏名も題名も1か所だけ。直し漏れは、もう起きない。', hint: ['「何が決まれば、その値が決まるか」を考えます。', '氏名は会員番号で決まります。題名と棚は本番号で決まります。'] } },
  6: { title: '集計の部屋', story: '怪しい会員を、数で絞りこむ。', kind: 'query', missions: [
    { ask: '「貸出」を会員番号ごとにまとめ、会員番号と件数を取り出す。', answer: 'SELECT 会員番号 , COUNT(*) FROM 貸出 GROUP BY 会員番号', tokens: ['SELECT', '会員番号', ',', 'COUNT(*)', 'FROM', '貸出', 'GROUP BY', '会員番号'], extra: ['HAVING', 'SUM(冊数)'], found: '会員番号4の貸出が、いちばん多い。', hint: ['まとめる列を GROUP BY に書きます。', '件数は COUNT(*) です。'] },
    { ask: '件数が3件以上の会員番号だけを取り出す。', answer: 'SELECT 会員番号 FROM 貸出 GROUP BY 会員番号 HAVING COUNT(*) >= 3', tokens: ['SELECT', '会員番号', 'FROM', '貸出', 'GROUP BY', '会員番号', 'HAVING', 'COUNT(*)', '>=', '3'], extra: ['WHERE', '<='], found: '該当は会員番号4だけ。やはりクロウだ。', hint: ['まとめた後の条件は、WHEREではなくHAVINGです。', 'HAVING COUNT(*) >= 3 です。'] }] },
  7: { title: '忘れられた会員', story: '副問合せで、平均より多い本を探す。', kind: 'query', missions: [
    { ask: '冊数が、全体の平均より多い本の題名を取り出す。', answer: 'SELECT 題名 FROM 本 WHERE 冊数 > ( SELECT AVG(冊数) FROM 本 )', tokens: ['SELECT', '題名', 'FROM', '本', 'WHERE', '冊数', '>', '(', 'SELECT', 'AVG(冊数)', 'FROM', '本', ')'], extra: ['MAX(冊数)', '<'], found: '人気の本は「星図」と「航海記」。禁書は1冊ずつしかない。', hint: ['平均は AVG(冊数) で求めます。', '( ) の中に、平均を求めるSELECTを書きます。'] }] },
  8: { title: 'やり直しの帳簿', story: '「復旧の書」を禁書の棚からAの棚へ移す。片方だけ更新されると、数が合わなくなる。', kind: 'tx', missions: [
    { ask: '棚「禁」の数を1減らし、棚「A」の数を1増やす。2つの更新を、ひとまとまりの処理として確定させる。', answer: "BEGIN ; UPDATE 蔵書数 SET 数 = 数 - 1 WHERE 棚 = '禁' ; UPDATE 蔵書数 SET 数 = 数 + 1 WHERE 棚 = 'A' ; COMMIT ;", tokens: ['BEGIN ;', "UPDATE 蔵書数 SET 数 = 数 - 1 WHERE 棚 = '禁' ;", "UPDATE 蔵書数 SET 数 = 数 + 1 WHERE 棚 = 'A' ;", 'COMMIT ;'], extra: ['ROLLBACK ;'], probe: 'SELECT 棚, 数 FROM 蔵書数', found: '帳簿の数が合った。途中で止まっても、半端な記録は残らない。', hint: ['始まりはBEGIN、確定はCOMMITです。', '2つのUPDATEを、BEGINとCOMMITではさみます。'] }] },
};
export type Cell = string | number | null | Uint8Array;
export interface Table { columns: string[]; values: Cell[][] }
export function sameTable(a: Table | undefined, b: Table | undefined, ordered = false) {
  const n = (t?: Table) => (t?.values ?? []).map((r) => JSON.stringify(r));
  const x = n(a), y = n(b); if ((a?.columns.length ?? 0) !== (b?.columns.length ?? 0) && (x.length || y.length)) return false;
  if (!ordered) { x.sort(); y.sort(); } return x.length === y.length && x.every((v, i) => v === y[i]);
}
/** SQLiteのエラーを、初心者にも分かる日本語にする */
export function explainError(m: string) {
  let r = /no such column: (.+)/.exec(m); if (r) return `「${r[1]}」という列はありません。表にある列名か確かめましょう。文字の値なら ' ' で囲みます。`;
  r = /no such table: (.+)/.exec(m); if (r) return `「${r[1]}」という表はありません。`;
  r = /near "(.+)": syntax error/.exec(m); if (r) return `「${r[1]}」のあたりで、書き方が正しくありません。順番は SELECT → FROM → WHERE → GROUP BY → HAVING → ORDER BY です。`;
  if (/incomplete input/.test(m)) return '文が途中で終わっています。';
  r = /ambiguous column name: (.+)/.exec(m); if (r) return `「${r[1]}」は両方の表にあります。「表名.列名」と書いて区別しましょう。`;
  if (/misuse of aggregate/.test(m)) return 'WHEREでは、COUNTなどの集約関数を使えません。まとめた後の条件は HAVING に書きます。';
  return `実行できませんでした（${m}）`;
}
