import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Context } from '@deepseek-ai/cordis';
import { SystemPrompt } from '@deepseek-ai/dsh-system-prompt';
import { ToolsService, validateJsonSchemaValue } from '@deepseek-ai/dsh-tools';
import * as plugin from '../dist/index.js';
import { SvgInspector } from '../dist/SvgInspector.js';

const inspector = new SvgInspector();

test('counts nested shapes and a box, ignoring comments and text content', () => {
  const result = inspector.inspect(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600">
    <!-- <path/> -->
    <g id="flow">
      <g id="n1" data-kind="box">
        <rect id="n1-rect" width="50" height="20"/>
        <text id="n1-label"><![CDATA[<path/>]]></text>
      </g>
    </g>
  </svg>`);
  assert.deepEqual(result, {
    width: '800', height: '600', total: 4,
    tags: [{ tag: 'g', count: 2 }, { tag: 'rect', count: 1 }, { tag: 'text', count: 1 }],
    issueCount: 0, issues: [],
  });
});

test('reports source lines for duplicate IDs, unnamed shapes and unsupported tags', () => {
  const result = inspector.inspect(`<svg>
    <rect id="a"/>
    <g id="b"><text id="a">Example</text></g>
    <circle/>
    <path id="route"/>
  </svg>`);
  assert.equal(result.issueCount, 3);
  assert.match(result.issues[0], /Line 3: duplicate id "a", first seen on line 2/);
  assert.match(result.issues[1], /Line 4: <circle> has no id/);
  assert.match(result.issues[2], /Line 5: <path> is outside/);
});

test('the root id is reserved but does not add a shape', () => {
  const result = inspector.inspect('<svg id="root">\n<g id="root"/></svg>');
  assert.equal(result.total, 1);
  assert.deepEqual(result.issues, ['Line 2: duplicate id "root", first seen on line 1.']);
});

test('matching part IDs in other groups or on wrong tags do not complete a box', () => {
  const result = inspector.inspect(`<svg>
    <g id="n1" data-kind="box">
      <circle id="n1-rect"/>
      <g id="sub"><text id="n1-label">Start</text></g>
    </g>
  </svg>`);
  assert.equal(result.issueCount, 2);
  assert.match(result.issues[0], /box #n1 lacks direct child rect#n1-rect/);
  assert.match(result.issues[1], /box #n1 lacks direct child text#n1-label/);
});

test('caps the findings sent to the model without losing their count', () => {
  const result = inspector.inspect('<svg>' + '<rect/>'.repeat(25) + '</svg>');
  assert.equal(result.issueCount, 25);
  assert.equal(result.issues.length, 20);
});

test('DSH registers, validates, executes, renders and unregisters the tool', async () => {
  const ctx = new Context();
  const prompt = await ctx.plugin(SystemPrompt);
  const registry = await ctx.plugin(ToolsService);
  const instance = await ctx.plugin(plugin);
  try {
    const tool = ctx.tools.get('inspect_svg');
    const args = { svg: '<svg><rect id="a"/></svg>' };
    const exec = { signal: new AbortController().signal };
    const result = await tool.execute(args, exec);
    assert.equal(result.total, 1);
    assert.deepEqual(validateJsonSchemaValue(tool.output.schema, result), []);
    assert.deepEqual(tool.output.render(args, result), [{ type: 'text', text: JSON.stringify(result) }]);
    for (const svg of [42, 'demo.svg', '<wrong/>', '<svg><g></svg>', '<!DOCTYPE svg><svg/>']) {
      await assert.rejects(tool.execute({ svg }, exec), { code: 'INVALID_ARGS' });
    }
    await assert.rejects(tool.execute(args, { signal: AbortSignal.abort() }), { name: 'AbortError' });
  } finally {
    await instance.dispose();
    assert.equal(ctx.tools.get('inspect_svg'), undefined);
    await registry.dispose();
    await prompt.dispose();
  }
});
