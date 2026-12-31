export interface Mail { from: string; addr: string; subj: string; body: string[]; bad: boolean; why: string; clue: number | null; clueText: string }
export const MAILS: Record<number, Mail[]> = {
  1: [
    { from: '王国銀行', addr: 'info@kingdom-bank.example.net.verify-login.example', subj: '【緊急】24時間以内に確認しないと口座を停止します', body: ['お客様の口座に不審な動きがありました。', '次のページで、暗証番号を入力してください。', 'http://verify-login.example/bank'], bad: true, why: '急がせて、暗証番号を入力させる手口です。アドレスの末尾が銀行のものではありません。', clue: 1, clueText: '暗証番号の入力を求めている' },
    { from: '要塞食堂', addr: 'shokudo@fort.example', subj: '来週の献立のお知らせ', body: ['来週の献立を掲示板に貼りました。', '水曜は魚のスープです。', '返信は不要です。'], bad: false, why: '社内のアドレスから届き、情報の入力も添付ファイルもありません。', clue: null, clueText: '' },
    { from: '守備隊長 アオイ', addr: 'aoi.fort@freemail.example', subj: '至急たのむ', body: ['会議中で電話に出られない。', '贈答用のカードを5枚買い、番号を写真で送ってほしい。', 'このことは誰にも言わないように。'], bad: true, why: '上司をよそおい、内密に金品を求める手口です。いつもと違うアドレスから届いています。', clue: 1, clueText: 'カードの番号を送るよう求めている' },
    { from: '情報システム係', addr: 'it-support@fort.example', subj: '点検のお知らせ', body: ['土曜の22時から、サーバの点検を行います。', '点検中は共有フォルダを使えません。', '質問は、内線204までどうぞ。'], bad: false, why: '社内のアドレスで、何かを入力させたり、開かせたりしていません。', clue: null, clueText: '' },
  ],
  4: [
    { from: '取引先 ミナト便', addr: 'minato@mlnato-bin.example', subj: 'Re: 6月分の請求書について', body: ['いつもお世話になっております。', '振込先が変わりましたので、今月分から新しい口座にお願いします。', '詳しくは添付の書類をご覧ください。'], bad: true, why: '「minato」の i が l に変わった、よく似たアドレスです。振込先の変更は、以前から知っている電話番号で確認します。', clue: 1, clueText: '振込先の変更を求めている' },
    { from: '取引先 ミナト便', addr: 'minato@minato-bin.example', subj: '6月分の納品書', body: ['いつもお世話になっております。', '今月分の納品書を、いつもの共有フォルダに入れました。', '内容の確認をお願いします。'], bad: false, why: 'いつものアドレスと、決められた受け渡し方法です。口座の変更なども求めていません。', clue: null, clueText: '' },
    { from: 'クラウド倉庫', addr: 'no-reply@cloud-soko.example', subj: 'ログインの確認コード', body: ['あなたの確認コードは 482913 です。', 'このコードを、誰にも教えないでください。', '心当たりがない場合は、パスワードを変更してください。'], bad: false, why: '正規の確認コードの通知です。リンクを押させたり、入力を求めたりしていません。ただし心当たりがなければ、パスワードを知られた可能性があります。', clue: null, clueText: '' },
    { from: '情報システム係', addr: 'it-support@fort.example', subj: '確認コードを教えてください', body: ['現在、アカウントの移行作業をしています。', '先ほど届いた6桁の確認コードを、このメールに返信してください。', '作業は本日中に終わります。'], bad: true, why: '社内のアドレスに見えても、確認コードを聞くことはありません。アドレスは偽装や乗っ取りができます。', clue: 1, clueText: '確認コードを教えるよう求めている' },
    { from: '採用担当', addr: 'saiyo@fort.example', subj: '応募書類の受付', body: ['応募書類を1件受け付けました。', '採用システムにいつもどおりログインし、確認してください。', '期限は来週の金曜です。'], bad: false, why: 'リンクではなく「いつもどおりログイン」と案内しています。自分で開いた正しいページなら安全です。', clue: null, clueText: '' },
  ],
};
export interface SealStep { act: string; who: string; ans: number; why: string; bad: string }
/** 公開鍵暗号の鍵。順番は [アオイの公開鍵, アオイの秘密鍵, ミドリの公開鍵, ミドリの秘密鍵] */
export const SEAL_KEYS = ['アオイの公開鍵', 'アオイの秘密鍵', 'ミドリの公開鍵', 'ミドリの秘密鍵'];
export const SEAL: SealStep[] = [
  { act: '手紙に電子署名を付ける', who: 'アオイ', ans: 1, why: '自分だけがもつ秘密鍵で署名します。アオイ本人にしか作れない印になります。', bad: '本人にしか作れない印にするには、本人だけがもつ鍵が必要です。' },
  { act: '手紙を、ミドリだけが読めるように暗号化する', who: 'アオイ', ans: 2, why: '受け取る人の公開鍵で暗号化します。元に戻せるのは、対になる秘密鍵をもつミドリだけです。', bad: '読めるのはミドリだけ、にしたいのです。ミドリの秘密鍵と対になる鍵はどれでしょう。' },
  { act: '届いた手紙を復号して読む', who: 'ミドリ', ans: 3, why: 'ミドリの公開鍵で暗号化されたので、ミドリの秘密鍵で復号します。', bad: 'ミドリの公開鍵で暗号化した手紙です。対になる鍵で元に戻します。' },
  { act: '電子署名を検証する', who: 'ミドリ', ans: 0, why: '署名した人の公開鍵で検証します。合えば、アオイが作ったことと、途中で書き換えられていないことが分かります。', bad: 'アオイの秘密鍵で作った署名です。対になる、だれでも使える鍵で確かめます。' },
];
export interface Control { id: string; name: string; cost: number; stops: string[]; why: string }
export const THREATS = [
  { id: 'list', name: 'パスワードリスト攻撃', desc: '他で漏れたIDとパスワードで、ログインを試みる', dmg: 30 },
  { id: 'ransom', name: 'ランサムウェア', desc: '共有フォルダのファイルを暗号化する', dmg: 40 },
  { id: 'inject', name: 'SQLインジェクション', desc: '問い合わせフォームから、データベースを操作しようとする', dmg: 35 },
  { id: 'insider', name: '退職者のアカウント', desc: '消し忘れた権限で、情報を持ち出す', dmg: 25 },
];
export const CONTROLS: Control[] = [
  { id: 'mfa', name: '多要素認証', cost: 3, stops: ['list'], why: 'パスワードが漏れても、もう1つの要素がないとログインできません。' },
  { id: 'backup', name: '切り離したバックアップ', cost: 3, stops: ['ransom'], why: '暗号化されても、切り離した複製から元に戻せます。' },
  { id: 'coding', name: 'プログラムの修正（プレースホルダ）', cost: 2, stops: ['inject'], why: '入力値が、SQLの命令として働かなくなります。' },
  { id: 'review', name: '権限の棚卸し', cost: 2, stops: ['insider'], why: '使わない権限を見つけて、取り消せます。' },
  { id: 'wallpaper', name: '注意ポスターの全面刷新', cost: 3, stops: [], why: '意識は高まりますが、これだけで攻撃は止まりません。' },
  { id: 'line', name: '回線の増強', cost: 4, stops: [], why: '速くはなりますが、今回の脅威には効きません。' },
  { id: 'pwchange', name: '全員のパスワードを毎週変更', cost: 2, stops: [], why: '負担が大きく、使い回しや覚えやすい文字列を招きます。' },
];
export const DEFEND = { budget: 10, limit: 0 };
export const defend = (ids: string[]) => { const cs = CONTROLS.filter((c) => ids.includes(c.id)); return { cost: cs.reduce((n, c) => n + c.cost, 0), hits: THREATS.map((t) => ({ t, by: cs.find((c) => c.stops.includes(t.id)) })), damage: THREATS.filter((t) => !cs.some((c) => c.stops.includes(t.id))).reduce((n, t) => n + t.dmg, 0) }; };
export const INCIDENT = {
  log: [
    { t: '09:02', m: 'tanaka  ログイン成功（社内）', bad: false }, { t: '09:15', m: 'suzuki  ファイル閲覧「献立表」', bad: false }, { t: '09:40', m: 'crow    ログイン成功（社外・退職者のID）', bad: true },
    { t: '09:41', m: 'crow    大量のファイルを暗号化', bad: true }, { t: '09:50', m: 'tanaka  印刷「納品書」', bad: false },
  ],
  steps: [
    { t: '感染した機器をネットワークから切り離す', why: '被害の広がりを、まず止めます。電源は切らず、証拠を残します。' },
    { t: '責任者（情報セキュリティ担当者）にすぐ報告する', why: '一人で抱えこまず、組織として対応します。' },
    { t: '記録を保全し、原因と影響の範囲を調べる', why: '直す前に、何が起きたかを確かめます。' },
    { t: '原因を取り除き、バックアップから復旧する', why: '原因が残ったまま戻すと、再び感染します。' },
    { t: '再発防止策を決めて、関係者に共有する', why: '次に備えて、手順や設定を見直します。' },
  ],
};
