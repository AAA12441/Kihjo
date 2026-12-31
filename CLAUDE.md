# CODE QUEST 開発メモ

FE（基本情報技術者試験）の学習RPG。Vite + React + TypeScript の完全静的アプリ。GitHub Pages で公開する。

## 守ること

1. **学習内容の正確さが最優先。** 自信のない知識は載せない。数値は `src/data` と別に計算して確かめる。
2. 問題はすべてオリジナル。過去問や市販の問題集を写さない。
3. 解かずに勝てる装備や仕組みを作らない。スタミナ、課金、広告、強い罰を入れない。
4. IPAの原文で確認していない制度の情報を断定しない（`src/config/exam.ts` の `verified`、確認の記録は `docs/RESEARCH.md`）。
5. 公開とpushは、利用者の許可を得てから。

## コマンド

`npm run dev` / `npm test` / `npm run build` / `npm run test:e2e`（build後に実行。`dist` を `/Kihjo/` で配信する）
変更したら typecheck・単体テスト・関係するE2Eを通す。画面を変えたら `SHOT=出力先 npx playwright test layout` で画像を見て確かめる。

## 構成

| 場所 | 役割 |
|---|---|
| `src/config` | バランスと試験制度の数値。ロジックに数値を直書きしない |
| `src/data` | 問題JSON、用語、しくみ、エリア、敵、装備 |
| `src/engine` | 戦闘・復習・生成問題・ダイブ・クエスト・擬似言語の実行器。Reactに依存しない純粋関数 |
| `src/games/logic` | ミニゲームの規則と解答例。`src/games/ui` が画面 |
| `src/store` | `schema.ts` 型と移行、`actions.ts` 純粋関数、`persist.ts` 保存、`store.ts` zustand |
| `src/art` `src/audio` | ピクセルアートと音。画像・音声ファイルは持たず、コードで作る |
| `src/ui` `src/screens` | 部品と画面 |

## 約束ごと

- 状態の変更は `act().run(純粋関数)` か `act().set()`。報酬の重複は `save.claimed` のキーで防ぐ。
- セーブの形を変えたら `SAVE_VERSION` を上げ、`MIGRATIONS` に1段足し、テストを書く。
- 問題や会話の途中で演出を割り込ませない（`useHold`）。
- 新しい漢字を使ったら `npm run fonts`。
- 文字は `rem`、ドット文字（DotGothic16）は見出しと数字だけ。長文は BIZ UDPGothic。
- 正誤や状態を色だけで伝えない。ドラッグ専用の操作を作らない。
