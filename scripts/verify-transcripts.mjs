import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const { values } = parseArgs({ options: {
  'base-only': { type: 'boolean' },
  'final-entry': { type: 'string' },
  'record-plugins': { type: 'boolean' },
} });
const root = fileURLToPath(new URL('../', import.meta.url));
const fixtures = join(root, 'doc', 'transcript');
const entry = join(root, 'dist', 'src', 'main.js');
const sessions = [
  { name: 'cli-1', base: true, saved: 'demo.svg' },
  { name: 'cli-regression', base: true },
  { name: 'cli-2', saved: 'flowchart-box.svg' },
  { name: 'cli-3' },
];

function compare(actual, expected, label) {
  if (actual.equals(expected)) return;
  let offset = 0;
  while (actual[offset] === expected[offset]) offset++;
  const line = expected.subarray(0, offset).toString().split('\n').length;
  throw new Error(`${label}: mismatch at byte ${offset}, line ${line}\n` +
    `expected: ${JSON.stringify(expected.toString().split('\n')[line - 1])}\n` +
    `  actual: ${JSON.stringify(actual.toString().split('\n')[line - 1])}`);
}

function verify({ name, base, saved }, cwd) {
  const input = readFileSync(join(fixtures, name + '.txt'));
  const expected = join(fixtures, name + '.expected.txt');
  const config = base ? join(fixtures, 'base.config.json') : join(root, 'plugins.config.json');
  if (name === 'cli-1') copyFileSync(join(fixtures, 'other.svg'), join(cwd, 'other.svg'));
  if (name === 'cli-3') {
    mkdirSync(join(cwd, 'plugins'));
    mkdirSync(join(cwd, 'docs'));
    writeFileSync(join(cwd, 'docs', 'nested.txt'), '');
    writeFileSync(join(cwd, 'notes.txt'), '');
    writeFileSync(join(cwd, '.hidden'), '');
  }

  // Keep both the directory path and the initial files identical for A and B.
  // Capture output in memory, so the dir plugin never sees logs.
  function run(args) {
    const child = spawnSync(process.execPath, args, { cwd, input, timeout: 15000 });
    if (child.error) throw child.error;
    assert.equal(child.status, 0, `${name} exited with ${child.status}: ${child.stderr}`);
    assert.equal(child.stderr.length, 0, child.stderr.toString());
    if (!saved) return { out: child.stdout };
    const file = join(cwd, saved);
    const svg = readFileSync(file);
    unlinkSync(file);
    return { out: child.stdout, svg };
  }

  if (base && values['final-entry']) {
    const final = run([resolve(values['final-entry'])]);
    compare(final.out, readFileSync(expected), name + ' final vs recorded baseline');
  }
  const code = run(base ? [entry, '--base'] : [entry]);
  const json = run([entry, '--config', config]);
  compare(json.out, code.out, name + ' config vs code');
  if (saved) compare(json.svg, code.svg, name + ' saved SVG');

  if (!base) assert.doesNotMatch(code.out.toString(), /^error:/m, name);
  if (name === 'cli-2') {
    assert.match(code.svg.toString(), /data-kind="box"/);
    assert.match(code.out.toString(), /g#n2 .*\(box\)/);
  }
  if (name === 'cli-3') {
    const lines = code.out.toString().split('\n');
    const listing = ['[DIR]  docs', '[DIR]  plugins', '[FILE]  .hidden', '[FILE]  notes.txt'];
    assert.deepEqual(lines.filter(line => /^\[(DIR|FILE)\]/.test(line)), [...listing, ...listing]);
    const full = 'circle: 1  rect: 1  text: 2  (total 4, containers 2)';
    assert.deepEqual(lines.filter(line => line.includes('(total ')), [
      '(total 0, containers 0)', full, 'circle: 1  rect: 1  text: 1  (total 3, containers 2)', full,
    ]);
  }
  // Never overwrite Phase 1 snapshots from Phase 2 code.
  if (!base && values['record-plugins']) writeFileSync(expected, code.out);
  else compare(code.out, readFileSync(expected), name + ' code vs expected');
  console.log(`${name}: ${code.out.length} bytes, A = B${base ? ' = final snapshot' : ''}`);
}

for (const session of sessions) {
  if (values['base-only'] && !session.base) continue;
  const cwd = mkdtempSync(join(tmpdir(), 'svg-transcript-'));
  try { verify(session, cwd); }
  finally { rmSync(cwd, { recursive: true, force: true }); }
}
