import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EditorSession } from '../src/contracts/index.js';
import { Composition } from '../src/host/Composition.js';
import { PluginLoader } from '../src/host/PluginLoader.js';
import { CommandRunner } from '../src/cli/CommandRunner.js';
import { MemoryStore } from './MemoryStore.js';

async function setup(names: string[]) {
  const registry = await new Composition().assemble(['--base']);
  const loader = new PluginLoader(registry);
  for (const name of ['shape-box', ...names]) {
    await loader.load('./plugins/' + name, async () => (await import('../plugins/' + name + '/index.js')).default);
  }
  const runner = new CommandRunner(new EditorSession(new MemoryStore(), registry));
  const run = (line: string) => runner.run(line).join('\n');
  run('init'); run('create g scene'); run('create box n1 0 0 100 40 "start" in scene');
  return run;
}

test('tags compose in registration order and can be disabled separately', async () => {
  const order = ['tree-box-label', 'tree-star'];
  for (const [plugins, expected] of [
    [order, 'g#n1 (box) *'], [[...order].reverse(), 'g#n1 * (box)'],
    [['tree-star'], 'g#n1 *'], [['tree-box-label'], 'g#n1 (box)'], [[], 'g#n1'],
  ] as [string[], string][]) {
    const run = await setup(plugins);
    assert.equal(run('tree n1').split('\n')[0], expected);
  }
});

test('save, failed save, undo, redo, read, canvas and init agree on a shared baseline', async () => {
  const run = await setup(['tree-box-label', 'tree-star']);
  const count = () => run('tree').match(/ \*$/gm)?.length ?? 0;
  assert.equal(count(), 5);
  run('save demo.svg'); assert.equal(count(), 0);
  run('set n1 fill green');
  const updated = run('tree');
  assert.equal(count(), 4);
  assert.match(updated, /g#n1 \(box\) \*$/m);
  assert.doesNotMatch(updated, /text#n1-label.*\*/);
  assert.match(run('save fail.svg'), /^error:/);
  assert.equal(run('tree'), updated);
  run('undo'); assert.equal(count(), 0);
  run('redo'); assert.equal(run('tree'), updated);
  run('read demo.svg'); assert.equal(count(), 0);
  run('canvas 200 100'); assert.equal(count(), 1);
  run('init'); assert.equal(count(), 0);
});
