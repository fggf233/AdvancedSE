import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Composition } from '../src/host/Composition.js';
import { PluginLoader } from '../src/host/PluginLoader.js';
import { CommandRunner } from '../src/cli/CommandRunner.js';
import { EditorSession } from '../src/contracts/index.js';
import { MemoryStore } from './MemoryStore.js';

test('each optional command appears in help and dispatch only when installed', async () => {
  for (const name of ['stats', 'dir']) {
    const registry = await new Composition().assemble(['--base']);
    const loader = new PluginLoader(registry);
    await loader.load('./plugins/command-' + name, async () => (await import('../plugins/command-' + name + '/index.js')).default);
    const runner = new CommandRunner(new EditorSession(new MemoryStore(), registry));
    const other = name === 'dir' ? 'stats' : 'dir';
    assert.ok(runner.run('help').includes(name));
    assert.ok(!runner.run('help').includes(other));
    assert.deepEqual(runner.run(other), ['error: unknown command: ' + other]);
    runner.run('init');
    assert.doesNotMatch(runner.run(name).join('\n'), /^error:/);
  }
});
