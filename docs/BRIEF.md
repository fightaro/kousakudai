# 工作台：分業の約束事

AIといっしょに作ったアプリ・ゲーム・サイトを、見て、その場で動かせる静的サイト（Astro 7）。全員これを読んでから始める。

## 見た目の核
カッティングマットの上に、紙に刷った作品が並ぶ。色と書体は `src/styles/tokens.css` の変数だけを使う。
- 角は丸めない（紙はカッターで切ったもの）。グラデーション、ガラス、絵文字アイコンは使わない。
- 黄色 `--blade` は「動かせる」印と主要な操作だけ。
- 文は日本語。使う人の側から、短く具体的に。「AIの力で」「革新的な」のような宣伝文句は書かない。

## 土台（変更しない。直したいときは最終報告に書く）
`src/content.config.ts`（作品の項目）、`src/site.config.ts`、`src/lib/works.ts`、`src/styles/tokens.css`、`astro.config.mjs`、`package.json`、この文書

## 担当
| 担当 | 中身 | 触ってよい場所 |
|---|---|---|
| 監督・画面（Claude） | 一覧、作品ページ、見た目、統合 | `src/pages` `src/layouts` `src/styles`、`src/components` のうち DemoStage 以外 |
| 収蔵（Codex） | 作品の複製・匿名化・撮影・説明文 | `public/demos` `src/content/works` `src/assets/works` `scripts/demos` |
| 機構（Codex） | 動かす枠、追加コマンド、テスト、公開手順 | `src/components/DemoStage.astro` `scripts/new-work.mjs` `tests` `.github` `README.md` |

同じフォルダで同時に作業している。担当外のファイルは書き換えない。`npm install` で依存を増やさない。git の commit / push はしない。

## 公開と個人情報
- 元の作品フォルダは読むだけ。書き換えない。複製して直す。
- 家族の名前、本名、勤務先、自宅の間取りは、画像・コード・コメント・ファイル名のどこにも残さない。
- サイトは外に出る前提。鍵、メールアドレス、端末名、ローカルの絶対パスも残さない。

## デモの決まり
1. `public/demos/<slug>/index.html` で始まり、すべて相対パスで動く。公開先が `/something/` の下になっても壊れない。
2. **保存は記憶の中だけ。** 公開先のドメインは本物の「そらいろクラフト」と同じになりうる。展示版が `localStorage` を使うと、家族の本物の記録を上書きする。すべてのデモのHTMLで、他のどのスクリプトより先に `scripts/demos/memory-storage.js` の中身を**直接埋め込み**（`npm run isolate`）、`localStorage` / `sessionStorage` をページ内だけの入れ物に差し替える。外部ファイルとして読まない。その1本だけ届かなかったときに本物へ書き込むため。
3. Service Worker は登録しない。`sw.js` は複製しない。manifest も外す。
4. 外部への通信はフォントの読み込みだけ。

## 部品の受け渡し
`DemoStage.astro` の props:
```ts
interface Props {
  title: string;                          // 作品名
  src: string;                            // base を付け終えたURL
  frame: 'desktop' | 'tablet' | 'phone';
  poster: ImageMetadata;                  // 動かす前に見せる画像
  posterAlt: string;
  note?: string;                          // 操作の注意
}
```
