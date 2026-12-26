import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { parse } from 'yaml';
import sharp from 'sharp';
import { guard } from '../scripts/demos/isolate.mjs';

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'work-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const run = (...args) => spawnSync(process.execPath, ['scripts/new-work.mjs', ...args], {
    encoding: 'utf8', env: { ...process.env, WORKS_ROOT: root },
  });
  const md = join(root, 'src/content/works/game-1.md');
  const data = () => parse(readFileSync(md, 'utf8').split('---')[1]);
  return { root, run, data, md };
}

test('仮画像付きの下書きを作り、同名では上書きしない', async t => {
  const { root, run, md, data } = fixture(t);
  const result = run('game-1');
  assert.equal(result.status, 0, result.stderr);
  assert.equal(data().draft, true);
  assert.equal(data().demo, undefined);
  assert.equal((await sharp(join(root, 'src/assets/works/game-1/cover.png')).metadata()).width, 1280);
  writeFileSync(md, '編集中');
  assert.equal(run('game-1').status, 1);
  assert.equal(readFileSync(md, 'utf8'), '編集中');
});

test('不正なIDや存在しないデモでは何も作らない', t => {
  const { root, run } = fixture(t);
  for (const slug of ['../out', '/tmp', 'a/b', 'A', '日本語', '', 'a_b']) {
    assert.match(run(slug).stderr, /半角/);
  }
  assert.match(run('game-1', '--demo', join(root, 'missing')).stderr, /index.html/);
  assert.deepEqual(readdirSync(root), []);
});

test('デモ複製時に不要なファイルを除き、保存処理を先頭に入れる', t => {
  const { root, run, data } = fixture(t);
  const source = join(root, 'source');
  mkdirSync(join(source, 'sub'), {recursive: true});
  for (const dir of ['.git', 'node_modules']) mkdirSync(join(source, dir));
  for (const file of ['.env', '.env.local', '.DS_Store', 'sw.js', 'a.zip', 'sub/a.db', 'sub/main.js']) {
    writeFileSync(join(source, file), '');
  }
  const html = '<HEAD lang="ja"><script src="sub/main.js"></script></HEAD>';
  writeFileSync(join(source, 'index.html'), html);
  writeFileSync(join(source, 'sub/page.html'), html);
  const result = run('game-1', '--demo', source);
  assert.equal(result.status, 0, result.stderr);
  assert.equal(data().demo.path, 'demos/game-1/index.html');
  const dest = join(root, 'public/demos/game-1');
  assert.deepEqual(readdirSync(dest, {recursive: true}).sort(), ['index.html', 'sub', 'sub/main.js', 'sub/page.html']);
  for (const page of ['index.html', 'sub/page.html']) {
    assert.equal(readFileSync(join(dest, page), 'utf8'), html.replace('ja">', () => `ja">${guard}\n`), page);
  }
  assert.equal(readFileSync(join(source, 'index.html'), 'utf8'), html);
});

test('保存処理を埋め込めないHTMLがあれば、途中の複製を残さない', t => {
  const { root, run, md } = fixture(t);
  const source = join(root, 'source');
  mkdirSync(join(source, 'sub'), {recursive: true});
  writeFileSync(join(source, 'index.html'), '<head></head>');
  writeFileSync(join(source, 'sub/page.html'), '<script src="main.js"></script>');
  const result = run('game-1', '--demo', source);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /page\.html/);
  for (const path of [md, join(root, 'public/demos/game-1'), join(root, 'src/assets/works/game-1')]) {
    assert.equal(existsSync(path), false, path);
  }
});
