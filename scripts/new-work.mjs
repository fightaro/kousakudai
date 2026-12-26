import { cpSync, lstatSync, mkdirSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { isolateAll } from './demos/isolate.mjs';

const root = resolve(process.env.WORKS_ROOT || fileURLToPath(new URL('../', import.meta.url)));
const [slug, flag, source, ...extra] = process.argv.slice(2);
const excluded = /^(?:node_modules|\.git|\.env.*|\.DS_Store|sw\.js|.*\.(?:zip|db))$/i;

function template() {
  return `---
title: "${slug}" # 作品名
summary: "ここに紹介文を書きます" # 一覧に出る一文（60字以内）
kind: ${source ? 'play' : 'look'} # play は遊ぶ、use は使う、look は見る
date: ${new Date().toLocaleDateString('sv-SE', {timeZone: 'Asia/Tokyo'})} # 最初に形になった日
ai: [] # 使ったAIの名前と役割。例 [{ name: Codex, role: 実装 }]
stack: [] # 技術名の一覧。例 [HTML, CSS]
cover: "../../assets/works/${slug}/cover.png" # 表紙の画像
coverAlt: "仮の表紙" # 画像の内容を言葉で説明
shots: [] # 追加画像。src は画像の場所、alt は説明、caption は添え書き
${source ? '' : '# '}demo: # 動かせる版がある場合だけ使う
${source ? '' : '# '}  path: demos/${slug}/index.html # public からの相対パス
${source ? '' : '# '}  frame: desktop # 画面の形。desktop、tablet、phone
#  phoneWidth: 360 # スマホ幅に対応した作品なら、描く幅(px)を書いて先頭の # を外す
${source ? '' : '# '}  note: "操作方法をここに書きます" # キーやタッチの説明
links: [] # 関連ページ。label は表示名、url はリンク先
featured: false # 一覧で大きく見せるときは true
draft: true # 公開するときは false
---

作ったきっかけや、試してほしいところを書きます。
`;
}

async function create() {
  if (!slug || !/^[a-z0-9-]+$/.test(slug) || !/[a-z0-9]/.test(slug)) {
    throw Error('作品IDは半角英小文字・数字・ハイフンで指定してください。例 npm run new -- my-game');
  }
  if (flag !== undefined && (flag !== '--demo' || !source || extra.length)) {
    throw Error('デモを付ける場合は --demo に続けてフォルダを1つ指定してください。');
  }
  const md = join(root, 'src/content/works', slug + '.md');
  const assets = join(root, 'src/assets/works', slug);
  const demo = join(root, 'public/demos', slug);
  for (const path of [md, assets, demo]) {
    if (lstatSync(path, {throwIfNoEntry: false})) throw Error('同じ作品IDが使われています。別のIDを指定してください。');
  }
  if (source) {
    const entry = join(source, 'index.html');
    if (!lstatSync(source, {throwIfNoEntry: false})?.isDirectory() ||
        !lstatSync(entry, {throwIfNoEntry: false})?.isFile()) {
      throw Error('デモが見つかりません。index.html が直下にあるフォルダを指定してください。');
    }
    if ((root + sep).startsWith(realpathSync(source) + sep) || demo.startsWith(realpathSync(source) + sep)) {
      throw Error('複製先を含んでいます。デモだけを別のフォルダに用意してください。');
    }
  }
  const created = [];
  try {
    for (const dir of source ? [assets, demo] : [assets]) {
      mkdirSync(dirname(dir), {recursive: true});
      mkdirSync(dir);
      created.push(dir);
    }
    await sharp({ create: {width: 1280, height: 800, channels: 3, background: '#e9efec'} })
      .png().toFile(join(assets, 'cover.png'));
    if (source) {
      cpSync(resolve(source), demo, {
        recursive: true,
        filter: path => path === resolve(source) || (!excluded.test(basename(path)) && !lstatSync(path).isSymbolicLink()),
      });
      isolateAll(demo);
    }
    mkdirSync(dirname(md), {recursive: true});
    writeFileSync(md, template(), {flag: 'wx'});
  } catch (error) {
    for (const dir of created) rmSync(dir, {recursive: true, force: true});
    throw error;
  }
  console.log(`下書きを作りました。src/content/works/${slug}.md と表紙を編集してください。`);
  if (source) console.log('public のデモは下書き中も公開されます。個人情報と保存処理を確認してください。');
}

create().catch(error => {
  console.error(error.code ? `作成できませんでした（${error.code}）。フォルダの場所、権限、空き容量を確認してください。` : error.message);
  process.exitCode = 1;
});
