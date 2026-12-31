# 素材とライセンス

## 自作（このリポジトリのために作成）

問題・解説・物語・用語集、ピクセルアート（`src/art`）、アイコン（`scripts/make-icons.mjs`）、音楽と効果音（`src/audio`、ブラウザで合成）。外部の画像・音声ファイルは使っていません。

## フォント

| 名前 | ライセンス | 同梱場所 |
|---|---|---|
| DotGothic16 | SIL Open Font License 1.1 | `public/licenses/DotGothic16-OFL.txt` |
| BIZ UDPGothic | SIL Open Font License 1.1 | `public/licenses/BIZUDPGothic-OFL.txt` |

使用する文字だけに絞ったものを `public/fonts` に置いています。作り直すときは、[google/fonts](https://github.com/google/fonts) の `ofl/dotgothic16` と `ofl/bizudpgothic` からTTFを `scripts/font-src/` に置き、`npm run fonts` を実行します。

## 実行時に使うライブラリ

React / React DOM / React Router / zustand / sql.js（いずれもMIT。sql.jsに含まれるSQLiteはパブリックドメイン）

## 開発用

Vite、vite-plugin-pwa、Vitest（MIT）、TypeScript・Playwright（Apache-2.0）、subset-font（BSD-3-Clause）
