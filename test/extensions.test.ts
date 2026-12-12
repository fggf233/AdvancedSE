import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Composition } from '../src/host/Composition.js';
import { PluginLoader } from '../src/host/PluginLoader.js';
import { CommandRunner } from '../src/cli/CommandRunner.js';
import { EditorSession, Group, type AttributeHandler } from '../src/contracts/index.js';
import { MemoryStore } from './MemoryStore.js';

async function fixture(...handlers: AttributeHandler[]) {
  const registry = await new Composition().assemble(['--base']);
  await registry.activate({
    activate(ctx) { handlers.forEach(handler => ctx.attribute(handler)); },
  }, {}, { name: 'test', contributes: { attributes: handlers.map(h => h.name) } });
  const session = new EditorSession(new MemoryStore(), registry);
  const runner = new CommandRunner(session);
  const run = (line: string) => runner.run(line).join('\n');
  for (const line of ['init', 'create g scene', 'create rect a 0 0 2 2 in scene', 'create circle b 1 1 1 in scene']) {
    assert.doesNotMatch(run(line), /^error:/);
  }
  return { run, session, registry };
}

test('a single handler can change two children with one undo and redo', async () => {
  const { run } = await fixture({
    name: 'batch',
    handles: (shape, key) => shape instanceof Group && key === 'paint',
    apply: (shape, _key, value) => shape.children.forEach(child => child.set('fill', value)),
  });
  const before = run('tree');
  run('set scene paint gold');
  const after = run('tree');
  assert.equal(after.match(/fill=gold/g)?.length, 2);
  run('undo'); assert.equal(run('tree'), before);
  run('redo'); assert.equal(run('tree'), after);
  run('set a fill red'); assert.match(run('tree a'), /fill=red/);
  assert.equal(run('set a label title'), 'error: unknown attribute: label');
});

test('handler failure preserves both history stacks, never falls back to a legal fill', async () => {
  const { run, session } = await fixture({
    name: 'broken', handles: (_shape, key) => key === 'fill',
    apply(shape) { shape.children[0].set('fill', 'partial'); throw new Error('interrupted'); },
  });
  run('move a 7 0'); run('undo');
  const before = run('tree'), current = session.document;
  assert.equal(run('set scene fill blue'), 'error: interrupted');
  assert.equal(session.document, current);
  assert.equal(run('tree'), before);
  run('redo'); assert.match(run('tree a'), /x=7/);
  run('undo'); run('undo'); assert.equal(session.document.has('b'), false);
});

test('ambiguous handlers fail before either can write, disabled plugins contribute nothing', async () => {
  const { run } = await fixture(...['one', 'two'].map(name => ({
    name, handles: () => true, apply() { assert.fail('ambiguous handler was called'); },
  })));
  assert.equal(run('set a fill red'), 'error: ambiguous attribute: fill');
  assert.doesNotMatch(run('tree'), /\*|\(box\)|fill=/);
  assert.doesNotMatch(run('help'), /^stats$|^dir$|create box/m);
  for (const cmd of ['stats', 'dir']) assert.equal(run(cmd), 'error: unknown command: ' + cmd);
});

test('code assembly uses the same staging, manifest and failure checks as config assembly', async () => {
  const { registry } = await fixture();
  const errors: string[] = [];
  const loader = new PluginLoader(registry, message => errors.push(message));
  const path = './plugins/builtin-commands';
  const tag = { name: 'trial', suffix: () => '!' };
  await loader.load(path, async () => ({ activate(ctx) { ctx.decorator(tag); } }));
  await loader.load(path, async () => ({ activate(ctx) { ctx.decorator(tag); ctx.decorator(tag); } }));
  await loader.load(path, async () => ({ async activate(ctx) { ctx.decorator(tag); throw new Error('stop'); } }));
  assert.match(errors[0], /^error: plugin manifest mismatch:/);
  assert.equal(errors[1], 'error: duplicate registration: decorators/trial');
  assert.match(errors[2], /failed to activate: .* \(stop\)/);
  assert.equal(registry.decorators.size, 0);
});
