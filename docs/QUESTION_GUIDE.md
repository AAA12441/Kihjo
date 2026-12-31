# 問題追加マニュアル

1. `src/data/questions/` から分野のファイル（例: `network.json`）を開く
2. 下のひな形をコピーして末尾に足す（前の問題の後ろに `,` を忘れない）
3. `npm run validate` を実行する。まちがいがあれば場所を教えてくれる
4. 新しい漢字を使ったら `npm run fonts`

```json
{
  "id": "A-NET-101",
  "area": "network",
  "concept": "subnet",
  "subject": "A",
  "goal": "サブネットのホスト数を計算できる",
  "diff": 3,
  "format": "calc",
  "q": "問題文",
  "choices": [
    { "t": "選択肢", "why": "正しい理由、またはまちがいの理由" },
    { "t": "選択肢", "why": "…" },
    { "t": "選択肢", "why": "…" },
    { "t": "選択肢", "why": "…" }
  ],
  "answer": 0,
  "explain": "解説",
  "steps": ["計算の手順1", "手順2"],
  "hints": ["軽いヒント", "ほとんど答えに近いヒント"],
  "terms": ["用語集にある言葉"],
  "tags": ["計算"],
  "source": "オリジナル",
  "verified": "review"
}
```

| 項目 | 説明 |
|---|---|
| `id` | ほかと重ならないこと。**一度公開したら変えない**（復習の記録と結びついている） |
| `area` | binary / logic / cpu / algo / network / database / security / dev / project / service / strategy |
| `concept` | `src/data/concepts.ts` のキー。たとえ・図・試験の注意点を共有する |
| `diff` | 1入門 2初級 3中級 4上級 5試験レベル 6チャレンジ |
| `answer` | 正解の番号。**0から**数える。表示順は毎回入れ替わる |
| `code` | 擬似言語や表。`○` で始めると行番号が付く |
| `keepOrder` | `true` で選択肢の順番を固定する |
| `verified` | `program`=プログラムで検証した、`review`=人が確認した |

科目Bのトレース問題は `"exec": { "call": "f(3)", "out": "6" }` を付けると、擬似言語を実際に動かして正解と照合する。計算問題は `tests/unit/questions.test.ts` に式を足して `program` にする。

## 確認すること

- 自分で解き直して、正解が1つだけか
- 「まちがいの理由」が、その選択肢の説明として正しいか
- 過去問や問題集の文・数値を写していないか
- 法律・制度・規格は、公式の資料で確かめたか

用語は `src/data/terms.ts`、しくみの解説は `src/data/concepts.ts` に足す。
