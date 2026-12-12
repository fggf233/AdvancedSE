import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { EditorSession } from '../src/application/EditorSession.js';
import { CommandRunner } from '../src/cli/CommandRunner.js';
import { FileDocumentStore } from '../src/infrastructure/FileDocumentStore.js';
import { SvgCodec } from '../src/infrastructure/SvgCodec.js';
import { Composition } from '../src/host/Composition.js';
import { PluginLoader } from '../src/host/PluginLoader.js';
import { builtins } from './builtins.js';

async function setup() {
  const registry = await new Composition().assemble(['--base']);
  await new PluginLoader(registry).load('./plugins/shape-box', async () => (await import('../plugins/shape-box/index.js')).default);
  const codec = new SvgCodec(registry);
  const session = new EditorSession(new FileDocumentStore(codec), registry);
  const runner = new CommandRunner(session);
  const run = (line: string) => runner.run(line).join('\n');
  run('init');
  run('create g scene');
  assert.match(run('create box n1 120 100 160 60 "开始" in scene'), /^box#n1 created/);
  return { session, run, codec };
}

test('box attributes, moving and deleting a nested composite each undo and redo as one edit', async () => {
  const { run, session } = await setup();
  run('create box n2 10 20 60 40 "end" in n1');
  for (const [edit, expected] of [
    ['set n1 fill #f5a623', /rect#n1-rect .*fill=#f5a623/],
    ['set n1 label "处理数据 v2"', /text#n1-label .*"处理数据 v2"/],
    ['move n1 0 100', /rect#n2-rect .*y=120/],
    ['delete n1', /g#scene$/],
  ] as const) {
    const before = run('tree');
    assert.doesNotMatch(run(edit), /^error:/);
    const after = run('tree');
    assert.match(after, expected);
    run('undo'); assert.equal(run('tree'), before);
    run('redo'); assert.equal(run('tree'), after);
  }
  run('undo');
  assert.equal(session.document.find('n1').attributes().has('fill'), false);
  assert.equal(session.document.find('n1-label').textContent, '处理数据 v2');
});

test('derived ids, required parts and ungroup are protected even on history branches', async () => {
  const { run } = await setup();
  run('create g n2-label');
  run('move n1 3 0'); run('undo');
  const before = run('tree');
  for (const line of ['create box n2 1 2 3 4 "test"', 'delete n1-rect', 'addto scene n1-label',
    'group bad n1-label', 'front n1-rect', 'back n1-label', 'ungroup n1']) {
    assert.match(run(line), /^error:/, line);
    assert.equal(run('tree'), before);
  }
  run('redo'); assert.match(run('tree'), /rect#n1-rect x=123/);
});

test('SVG read restores box behavior, falls back without the plugin and rejects invalid input atomically', async t => {
  const { session, run } = await setup();
  const root = mkdtempSync(join(tmpdir(), 'box-session-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const file = join(root, 'sample.svg');
  run('set n1 label "a & b"');
  assert.match(run(`save "${file}"`), /^saved/);
  const source = readFileSync(file, 'utf8');
  assert.match(source, /data-kind="box"/);
  const fallback = new SvgCodec(builtins).decode(source).document;
  assert.equal(fallback.find('n1').kind, undefined);
  assert.equal(fallback.find('n1-label').textContent, 'a & b');
  assert.throws(() => fallback.find('n1').set('label', 'a'), /unknown attribute/);
  run('init'); run(`read "${file}"`);
  assert.equal(session.document.find('n1').kind, 'box');
  run('set n1 label "new"'); run('undo');
  const current = session.document;
  for (const invalid of [source.replace('n1-label', 'wrong'), source.replace('<rect ', '<circle '),
    source.replace('n1-label', 'n1-rect')]) {
    writeFileSync(file, invalid);
    assert.match(run(`read "${file}"`), /^error:/);
    assert.equal(session.document, current);
  }
  run('redo'); assert.equal(session.document.find('n1-label').textContent, 'new');
});
