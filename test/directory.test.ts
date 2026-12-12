import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DirCommand, NodeDirectoryAdapter, type DirectoryEntry } from '../plugins/command-dir/index.js';
import { EditorSession } from '../src/application/EditorSession.js';
import { Arguments } from '../src/commands/Arguments.js';
import { Group } from '../src/domain/Group.js';
import { MemoryStore } from './MemoryStore.js';

const args = new Arguments([]);

test('dir works before init, includes hidden entries and sorts each group deterministically', () => {
  const session = new EditorSession(new MemoryStore());
  const entries: DirectoryEntry[] = [
    { kind: 'file', name: 'z.txt' }, { kind: 'directory', name: 'src' },
    { kind: 'file', name: '.hidden' }, { kind: 'directory', name: '.' },
    { kind: 'other', name: 'link' }, { kind: 'directory', name: '..' },
    { kind: 'directory', name: 'docs' }, { kind: 'file', name: 'A.txt' },
  ];
  const dir = new DirCommand({ list: () => entries });
  const expected = ['[DIR]  docs', '[DIR]  src', '[FILE]  .hidden', '[FILE]  A.txt', '[FILE]  z.txt', '[OTHER]  link'];
  assert.deepEqual(dir.execute(session, args), expected);
  entries.reverse();
  assert.deepEqual(dir.execute(session, args), expected);
  assert.deepEqual(new DirCommand({ list: () => [] }).execute(session, args), ['(empty directory)']);
  assert.throws(() => dir.execute(session, new Arguments([{ value: '.', quoted: false }])), /invalid arguments/);
});

test('dir successes and failures preserve the document, working directory and both history stacks', () => {
  const session = new EditorSession(new MemoryStore());
  const cwd = process.cwd();
  const dir = new DirCommand({ list: path => [{ kind: 'file', name: path }] });
  const failing = new DirCommand({ list: () => { throw new Error('unreadable'); } });
  session.init(320, 200);
  session.save('folder/example.svg');
  session.read('folder/example.svg');
  for (const id of ['first', 'second']) {
    const before = session.document.clone();
    const after = before.clone();
    after.add(new Group(id));
    session.edit({
      description: id,
      perform: () => ({ document: after.clone(), message: id }),
      undo: () => before.clone(),
      redo: () => after.clone(),
    });
  }
  session.undo();
  const current = session.document;
  assert.throws(() => failing.execute(session, args), { message: `cannot read directory: ${cwd}` });
  assert.deepEqual(dir.execute(session, args), [`[FILE]  ${cwd}`]);
  assert.equal(process.cwd(), cwd);
  assert.equal(session.document, current);
  assert.deepEqual(session.document.all().map(s => s.id), ['first']);
  session.redo();
  assert.deepEqual(session.document.all().map(s => s.id), ['first', 'second']);
  session.undo();
  session.undo();
  assert.equal(session.document.all().length, 0);
});

test('NodeDirectoryAdapter lists only the immediate entries of the real process directory', () => {
  const session = new EditorSession(new MemoryStore());
  const dir = new DirCommand(new NodeDirectoryAdapter());
  const cwd = process.cwd();
  const path = mkdtempSync(join(tmpdir(), 'svg-dir-'));
  try {
    process.chdir(path);
    assert.deepEqual(dir.execute(session, args), ['(empty directory)']);
    mkdirSync('src');
    mkdirSync('docs');
    writeFileSync(join('src', 'hidden-by-depth.svg'), '');
    writeFileSync('my file.svg', '');
    writeFileSync('.hidden', '');
    assert.deepEqual(dir.execute(session, args), ['[DIR]  docs', '[DIR]  src', '[FILE]  .hidden', '[FILE]  my file.svg']);
  } finally {
    process.chdir(cwd);
    rmSync(path, { recursive: true, force: true });
  }
});
