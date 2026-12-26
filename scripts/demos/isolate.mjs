// 展示版のHTMLに、保存先をページ内だけに切り替える処理を直接埋め込む。
// 外部ファイルにすると、その1本だけ通信に失敗したとき本物の記録を上書きしてしまう。
// 使い方: npm run isolate（public/demos の全HTMLに適用。何度実行しても同じ結果になる）
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = readFileSync(new URL('./memory-storage.js', import.meta.url), 'utf8').trim();
export const guard = `<script data-isolate>\n${source}\n</script>`;

export function isolate(html) {
  const clean = html
    .replace(/<script data-isolate>[\s\S]*?<\/script>\n?/g, '')
    .replace(/<script\b[^>]*memory-storage\.js[^>]*><\/script>\n?/g, '');
  const head = /<head(?:\s[^>]*)?>/i.exec(clean);
  if (!head || /<script\b/i.test(clean.slice(0, head.index))) {
    throw Error('HTMLの最初のスクリプトより前に <head> を置いてください。');
  }
  const at = head.index + head[0].length;
  return `${clean.slice(0, at)}${guard}\n${clean.slice(at).replace(/^\n/, '')}`;
}

/** フォルダの中の全HTMLに埋め込む */
export function isolateAll(dir) {
  const files = readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile() && /\.html?$/i.test(f.name))
    .map((f) => join(f.parentPath, f.name));
  for (const file of files) {
    try {
      writeFileSync(file, isolate(readFileSync(file, 'utf8')));
    } catch (error) {
      throw Error(`${file}: ${error.message}`);
    }
  }
  return files;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const files = isolateAll(fileURLToPath(new URL('../../public/demos/', import.meta.url)));
  console.log(`${files.length}個のHTMLに埋め込みました。`);
}
