import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { guard } from '../scripts/demos/isolate.mjs';

const demos = 'public/demos';
const works = 'src/content/works';
const read = path => readFileSync(path, 'utf8');
const file = path => statSync(path, {throwIfNoEntry: false})?.isFile();
const list = dir => readdirSync(dir, { recursive: true, withFileTypes: true });

test('展示ファイルに非公開データや端末のパス、Service Worker を含めない', () => {
  const errors = [];
  for (const entry of list(demos)) {
    const path = join(entry.parentPath, entry.name);
    if (entry.isSymbolicLink() || /^(?:\.git|\.env.*|.*\.db|sw\.js)$/i.test(entry.name)) errors.push(path);
    if (!entry.isFile() || !/\.(?:[cm]?js|html?|css|svg|json|map|txt|md|xml|webmanifest)$/i.test(path)) continue;
    const text = read(path);
    if (/serviceWorker\s*\??\.\s*register\s*\(/i.test(text)) errors.push(path + ' 登録処理');
    if (/file:\/\/|\/(?:Users|home|private\/var)\/|[a-z]:\\+Users\\+/i.test(text)) errors.push(path + ' 端末のパス');
    if (/\b(?:src|href)\s*=\s*["']?\s*\/|url\(\s*["']?\//i.test(text)) errors.push(path + ' 絶対パス');
    if (/\.html?$/i.test(path)) {
      const html = text.replace(/<!--[\s\S]*?-->/g, '');
      // 外部ファイルだと、その1本が届かないだけで本物の記録に書き込む。必ず直接埋め込む。
      const at = html.search(/<script\b/i);
      if (at < 0 || !html.startsWith(guard, at)) errors.push(path + ' 保存処理が先頭に埋め込まれていない（npm run isolate）');
      if (/<link\b[^>]*\brel=["']manifest/i.test(html)) errors.push(path + ' manifest');
    }
  }
  assert.deepEqual(errors, []);
});

test('各デモに入口がある', () => {
  for (const entry of readdirSync(demos, {withFileTypes: true})) {
    if (entry.isDirectory()) assert.ok(file(join(demos, entry.name, 'index.html')), entry.name);
  }
});

test('作品の demo.path が展示フォルダ内のファイルを指す', () => {
  for (const entry of list(works)) {
    if (!entry.isFile() || !/^[^_].*\.md$/.test(entry.name)) continue;
    const path = join(entry.parentPath, entry.name);
    const header = read(path).match(/^---\r?\n([\s\S]*?)^---\s*$/m);
    assert.ok(header, path);
    const { demo } = parse(header[1]);
    if (demo) {
      assert.match(demo.path, /^demos\/(?!.*\.\.).+\.html$/, path);
      assert.ok(file(join('public', demo.path)), path + ' → ' + demo.path);
    }
  }
});
