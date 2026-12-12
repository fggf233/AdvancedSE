import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8', cwd: new URL('../', import.meta.url) }).trim();
const stages = [
  ['5f1a181', 'dc2468a', ['command-stats', 'command-dir']],
  ['4ad6b72', '6670da9', ['shape-box']],
  ['06ed03f', '6c234a0', ['tree-box-label', 'tree-star']],
];

for (const [a, b, packages] of stages) {
  for (const [commit, changed] of [[a, 'src/host/Composition.ts'], [b, 'plugins.config.json']]) {
    const parent = commit + '^';
    // Check the old trees exist so that a typo cannot produce a false pass.
    for (const path of ['src', 'src/host/PluginLoader.ts', 'plugins', 'plugins/builtin-shapes', 'plugins/builtin-commands']) {
      git('cat-file', '-e', parent + ':' + path);
    }
    for (const name of packages) {
      assert.equal(git('ls-tree', parent, '--', 'plugins/' + name), '');
      git('cat-file', '-e', commit + ':plugins/' + name + '/package.json');
    }
    const exclusions = packages.map(name => ':(exclude)plugins/' + name);
    assert.equal(git('diff', '--name-only', parent, commit, '--', 'src', 'plugins', ...exclusions,
      ':(exclude)src/host/Composition.ts'), '');
    assert.equal(git('diff', '--name-status', parent, commit, '--', '.', ...exclusions, ':(exclude)test'), 'M\t' + changed);
    console.log(commit + '  ' + changed + '  + ' + packages.join(', '));
  }
  assert.equal(git('diff', '--name-only', a, b, '--', 'plugins', 'test'), '');
}
