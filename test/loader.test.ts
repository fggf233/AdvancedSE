import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// Use actual ESM packages outside the project. The process cwd stays at the
// project root, so a loader resolving paths against cwd will fail these tests.
function fixture(t: TestContext) {
  const root = mkdtempSync(join(tmpdir(), 'svg plugins-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const config = join(root, 'plugins.config.json');

  function install(folder: string, contributes: Record<string, string[]>, source: string) {
    const path = join(root, folder);
    const name = folder.replace(/^node_modules\//, '');
    mkdirSync(path, { recursive: true });
    writeFileSync(join(path, 'package.json'), JSON.stringify({ name, type: 'module', main: 'index.js', contributes }));
    writeFileSync(join(path, 'index.js'), source);
  }

  function run(plugins: unknown[] | string, input: string) {
    writeFileSync(config, typeof plugins === 'string' ? plugins : JSON.stringify({ plugins }));
    const result = spawnSync(process.execPath, ['dist/src/main.js', '--config', config], {
      input: 'init\n' + input + '\n', encoding: 'utf8', timeout: 10000,
    });
    if (result.error) throw result.error;
    assert.equal(result.status, 0, result.stderr);
    assert.match(result.stdout, /^canvas 800x600 created$/m);
    return result.stdout + result.stderr;
  }
  return { install, run, root };
}

function plugin(body: string) {
  return `export default new class { activate(ctx, options) { ${body} } }();`;
}

function command(name: string, result = JSON.stringify(name)) {
  return `ctx.command({ name: '${name}', help: '${name}', execute() { return [${result}]; } });`;
}

test('relative modules and package names accept options, skip disabled entries and compare name sets', t => {
  const { install, run } = fixture(t);
  install('local', { commands: ['hello', 'second'] },
    plugin(command('second') + command('hello', 'options.message')));
  install('node_modules/@demo/extra', { commands: ['extra'] }, plugin(command('extra')));
  install('disabled', {}, 'throw new Error("disabled module was evaluated");');
  const output = run([
    { module: './disabled', enabled: false },
    { module: './local', options: { message: 'custom greeting' } },
    { module: '@demo/extra' },
  ], 'hello\nsecond\nextra');
  assert.doesNotMatch(output, /^error:/m);
  assert.match(output, /^custom greeting\r?\nsecond\r?\nextra$/m);
});

test('an exports map and a nested module type file do not hide the package contributions', t => {
  const { root, run } = fixture(t);
  const folder = join(root, 'node_modules', '@demo', 'nested');
  mkdirSync(join(folder, 'dist'), { recursive: true });
  writeFileSync(join(folder, 'package.json'), JSON.stringify({
    name: '@demo/nested', exports: './dist/main.js', contributes: { commands: ['extra'] },
  }));
  writeFileSync(join(folder, 'dist', 'package.json'), '{"type":"module"}');
  writeFileSync(join(folder, 'dist', 'main.js'), plugin(command('extra')));
  const output = run([{ module: '@demo/nested' }], 'extra');
  assert.doesNotMatch(output, /^error:/m);
  assert.match(output, /^extra$/m);
});

test('missing module and missing default export each report an error and allow later plugins', t => {
  const { install, run } = fixture(t);
  install('named', {}, 'export const activate = () => {};');
  install('next', { commands: ['hello'] }, plugin(command('hello')));
  const output = run([{ module: './missing' }, { module: './named' }, { module: './next' }], 'hello');
  assert.match(output, /^error: plugin not found: \.\/missing$/m);
  assert.match(output, /^error: plugin has no default export: \.\/named$/m);
  assert.match(output, /^hello$/m);
});

test('manifest mismatch checks categories as well as names and discards all staged commands', t => {
  const { install, run } = fixture(t);
  install('mismatch', { attributes: ['ghost'], commands: ['retry'] }, plugin(command('ghost') + command('retry')));
  install('recovery', { commands: ['retry'] }, plugin(command('retry', '"accepted"')));
  const output = run([{ module: './mismatch' }, { module: './recovery' }], 'ghost\nretry');
  assert.match(output, /^error: plugin manifest mismatch: mismatch \(declared: .*registered: .*\)$/m);
  assert.match(output, /^error: unknown command: ghost$/m);
  assert.match(output, /^accepted$/m);
});

test('activation failure rolls back partial registration without clearing previous successes', t => {
  const { install, run } = fixture(t);
  install('first', { commands: ['before'] }, plugin(command('before')));
  install('broken', { commands: ['partial'] }, plugin(command('partial') + 'throw new Error("interrupted");'));
  install('next', { commands: ['after'] }, plugin(command('after')));
  const output = run([{ module: './first' }, { module: './broken' }, { module: './next' }], 'before\npartial\nafter');
  assert.match(output, /^error: plugin failed to activate: broken \(interrupted\)$/m);
  assert.match(output, /^before$/m);
  assert.match(output, /^error: unknown command: partial$/m);
  assert.match(output, /^after$/m);
});

test('duplicate command rejects only the later plugin, including its earlier registrations', t => {
  const { install, run } = fixture(t);
  install('z-first', { commands: ['hello'] }, plugin(command('hello', '"original"')));
  install('a-later', { commands: ['partial', 'hello'] }, plugin(command('partial') + command('hello', '"replacement"')));
  install('next', { commands: ['after'] }, plugin(command('after')));
  const output = run([{ module: './z-first' }, { module: './a-later' }, { module: './next' }], 'hello\npartial\nafter');
  assert.match(output, /^error: duplicate registration: commands\/hello$/m);
  assert.match(output, /^original$/m);
  assert.doesNotMatch(output, /^replacement$/m);
  assert.match(output, /^error: unknown command: partial$/m);
  assert.match(output, /^after$/m);
});

test('a plugin cannot catch its own duplicate and commit the rest of its registrations', t => {
  const { install, run } = fixture(t);
  install('partial', { commands: ['trial'] }, plugin(command('trial') + 'try {' + command('trial') + '} catch {}'));
  const output = run([{ module: './partial' }], 'trial');
  assert.match(output, /^error: duplicate registration: commands\/trial$/m);
  assert.match(output, /^error: unknown command: trial$/m);
});

test('missing nested dependency and module evaluation failure are distinct from absent plugins', t => {
  const { install, run } = fixture(t);
  install('dependency', {}, 'import "./missing-child.js"; export default {};');
  install('evaluation', {}, 'throw new Error("evaluation failed");');
  install('next', { commands: ['after'] }, plugin(command('after')));
  const output = run([{ module: './dependency' }, { module: './evaluation' }, { module: './next' }], 'after');
  assert.doesNotMatch(output, /^error: plugin not found:/m);
  assert.match(output, /^error: .*missing-child\.js/m);
  assert.match(output, /^error: .*evaluation failed/m);
  assert.match(output, /^after$/m);
});

test('invalid JSON or structure selects built-ins only even if a valid entry appears first', t => {
  const { install, run } = fixture(t);
  install('local', { commands: ['custom'] }, plugin(command('custom')));
  for (const config of ['{', '{"plugins":{}}', [{ module: './local' }, { module: 7 }]]) {
    const output = run(config, 'custom\ncreate g scene\ntree');
    assert.match(output, /^error: invalid plugin config$/m);
    assert.match(output, /^error: unknown command: custom$/m);
    assert.match(output, /^g#scene created$/m);
  }
});
