import { test } from 'node:test';
import assert from 'node:assert/strict';
import { StatsCommand } from '../plugins/command-stats/index.js';
import { EditorSession } from '../src/application/EditorSession.js';
import { Arguments } from '../src/commands/Arguments.js';
import { Group } from '../src/domain/Group.js';
import { SampleLeaf } from './SampleLeaf.js';
import { MemoryStore } from './MemoryStore.js';

const args = new Arguments([]);

test('stats excludes the root but includes empty containers and accepts no arguments', () => {
  const session = new EditorSession(new MemoryStore());
  session.init(800, 600);
  const stats = new StatsCommand();
  assert.deepEqual(stats.execute(session, args), ['(total 0, containers 0)']);
  session.document.add(new Group('empty'));
  assert.deepEqual(stats.execute(session, args), ['(total 0, containers 1)']);
  assert.throws(() => stats.execute(session, new Arguments([{ value: 'empty', quoted: false }])), /invalid arguments/);
});

test('stats visits nested leaves first and follows the current sibling order without changing it', () => {
  const session = new EditorSession(new MemoryStore());
  session.init(800, 600);
  const doc = session.document;
  doc.add(new Group('outer'));
  doc.add(new Group('pair'), 'outer');
  doc.add(new SampleLeaf('title', 'text'), 'pair');
  doc.add(new SampleLeaf('frame', 'rect'), 'pair');
  doc.add(new SampleLeaf('label', 'text'), 'outer');
  doc.add(new SampleLeaf('point', 'circle'));
  const stats = new StatsCommand();
  assert.deepEqual(stats.execute(session, args), ['text: 2  rect: 1  circle: 1  (total 4, containers 2)']);
  doc.back('point');
  assert.deepEqual(stats.execute(session, args), ['circle: 1  text: 2  rect: 1  (total 4, containers 2)']);
  assert.deepEqual(doc.all().map(node => node.id), ['point', 'outer', 'pair', 'title', 'frame', 'label']);
  assert.throws(() => session.undo(), /undo not allowed after io command/);
});
