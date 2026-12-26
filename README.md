# 工作台

作品を一覧から選び、その場で試せる静的サイトです。作品ごとにMarkdownを1枚使います。

公開先：https://fightaro.github.io/kousakudai/

## 手元で見る

Node.js 24 の最新版を用意し、このフォルダで次を実行します。

```sh
npm ci
npm run dev
```

ターミナルに出るURLを開きます。編集すると画面に反映されます。終了は Control + C です。

## 作品を足す

次のどちらかを実行します。作品IDはURLに使うので、半角英小文字・数字・ハイフンで決めます。

```sh
npm run new -- my-work
npm run new -- my-game --demo "./展示用ゲーム"
```

1. Obsidianなどで `src/content/works/作品ID.md` を開き、冒頭のコメントに沿って書き換えます。使ったAIが不明なら空欄の配列のままで構いません。
2. `src/assets/works/作品ID/cover.png` を表紙に差し替え、`coverAlt` に画像の内容を書きます。
3. 手元で確認し、公開するときに `draft: false` にします。下書きは開発画面だけに出ます。

手書きなら同じ場所に画像とMarkdownを用意します。たとえば `my-work.md` の最小例です。

```md
---
title: 紙の時計
summary: 針を動かして時刻を読む練習ができます。
kind: look
date: 2026-12-01
cover: ../../assets/works/my-work/cover.png
coverAlt: 白い文字盤に青い長針と赤い短針
draft: true
---

ここに作品の説明を書きます。
```

## デモと公開前の確認

**下書きでも public 以下はすべて公開されます。** GitHubに送る前に、コード、コメント、画像、ファイル名に本名・家族の名前・勤務先・自宅の間取り・鍵・メールアドレスが残っていないか確認してください。公開リポジトリでは下書きの原稿も読めます。

`--demo` は静的なフォルダを `public/demos/作品ID/` に複製し、中の全HTMLに保存処理を埋め込みます。手書きなら冒頭の設定に `demo: { path: demos/my-work/index.html, frame: desktop }` を足し、次を実行します。

```sh
npm run isolate
```

同じ公開先の本物の記録を上書きしないよう、localStorage と sessionStorage をページ内の一時保存に切り替えます。再読み込みで記録が消えることを確認してください。IndexedDBなど別の保存処理は個別に外します。ファイルは相対パスで参照し、Service Worker の登録・manifest・フォント以外の外部通信も外してください。自分で安全性を確認した作品だけを置きます。

```sh
npm test && npm run check && npm run build
npm run preview
```

公開版で下書きが一覧から消え、スマホでもデモが収まるか確認します。キーボード操作中は Escape で全画面を解除し、通常表示で Escape を押すと「最初から」に戻れます。

## GitHub Pages に出す

1. リポジトリの Settings → Pages → Build and deployment で Source を GitHub Actions にします。
2. 変更をコミットして main に push します。手動の場合は Actions → 工作台を公開 → Run workflow で main を選びます。
3. 検査とビルドが通ったら、deploy に表示されるURLで画像とデモを確認します。公開先のパスは自動で設定されます。
