import { test } from 'node:test';
import assert from 'node:assert/strict';
import plugin, { BoxAttributes, BoxProvider } from '../plugins/shape-box/index.js';
import { GeometryShape, Group, SvgDocument, type ShapeCreator } from '../src/contracts/index.js';

class Part extends GeometryShape {
  constructor(id: string, type: string) { super(id, type, ['x'], ['y'], []); }
  override set(name: string, value: string): void { this.put(name, value); }
  override get textContent(): string | null { return this.attributes().get('text') ?? null; }
  override clone(): Part { return this.copyInto(new Part(this.id, this.type)) as Part; }
}

const factory: ShapeCreator = {
  create(type, id, params) {
    const part = new Part(id, type);
    const names = type === 'rect' ? ['x', 'y', 'width', 'height', 'fill'] : ['x', 'y', 'text'];
    names.forEach((key, index) => part.set(key, params[index]));
    return part;
  },
};
const provider = new BoxProvider();
const attributes = new BoxAttributes();
const params = ['120', '100', '160', '60', '开始'];

test('box registers its provider and attribute handler together', () => {
  const registrations: string[] = [];
  plugin.activate({
    shape: value => registrations.push(`shape/${value.name}`),
    attribute: value => registrations.push(`attribute/${value.name}`),
    command: () => assert.fail(), decorator: () => assert.fail(),
  });
  assert.deepEqual(registrations, ['shape/box', 'attribute/box-attributes']);
});

test('box builds the example using the supplied shape creator', () => {
  const box = provider.create('n1', params, factory);
  assert.equal(box.kind, 'box');
  assert.equal(box.label, 'g#n1');
  assert.equal(box.creationMessage, 'box#n1 created (g#n1 + rect#n1-rect + text#n1-label)');
  const [rect, text] = box.children;
  assert.deepEqual(Object.fromEntries(rect.attributes()), {
    x: '120', y: '100', width: '160', height: '60', fill: '#4a90d9',
  });
  assert.deepEqual(Object.fromEntries(text.attributes()), { x: '140', y: '135', text: '开始' });
  assert.throws(() => provider.create('x', params.slice(0, 4), factory), /invalid arguments/);
  assert.throws(() => provider.create('x', ['0', '0', '-1', '2', 'a'], factory), /width/);
});

test('box attributes update only the corresponding parts of a deep copy', () => {
  const original = provider.create('n1', params, factory);
  original.set('stroke', 'black');
  const copy = original.clone();
  assert.equal(copy.attributes().get('stroke'), 'black');
  assert.equal(attributes.handles(copy, 'fill'), true);
  assert.equal(attributes.handles(copy, 'label'), true);
  assert.equal(attributes.handles(copy, 'stroke'), false);
  assert.equal(attributes.handles(copy.children[0], 'fill'), false);
  assert.equal(attributes.handles(new Group('plain'), 'label'), false);
  assert.equal(attributes.apply(copy, 'fill', 'red'), 'box#n1 fill propagated to n1-rect');
  assert.equal(attributes.apply(copy, 'label', '处理数据 v2'), 'box#n1 label updated: "处理数据 v2"');
  assert.equal(copy.children[0].attributes().get('fill'), 'red');
  assert.equal(copy.children[1].textContent, '处理数据 v2');
  assert.equal(copy.attributes().has('fill'), false);
  assert.equal(original.children[0].attributes().get('fill'), '#4a90d9');
  assert.equal(original.children[1].textContent, '开始');
});

test('box preserves required children during nesting, movement, deletion and regrouping', () => {
  const doc = new SvgDocument();
  doc.add(provider.create('n1', params, factory));
  doc.add(provider.create('n2', params, factory), 'n1');
  doc.find('n1').move(5, 100);
  assert.equal(doc.find('n1-rect').attributes().get('y'), '200');
  assert.equal(doc.find('n2-label').attributes().get('x'), '145');
  assert.throws(() => doc.ungroup('n2'), /cannot ungroup composite shape: n2/);
  assert.throws(() => doc.delete('n1-rect'), /cannot remove required box part: n1-rect/);
  assert.throws(() => doc.addTo('n1', 'n2-label'), /cannot remove required box part: n2-label/);
  assert.equal(doc.find('n2-label').parent, doc.find('n2'));
  doc.group('flow', ['n1']);
  doc.delete('n2');
  assert.deepEqual(doc.all().map(shape => shape.id), ['flow', 'n1', 'n1-rect', 'n1-label']);
});

test('a derived id conflict leaves the document untouched', () => {
  const doc = new SvgDocument();
  doc.add(new Group('n1-label'));
  assert.throws(() => doc.add(provider.create('n1', params, factory)), /id already exists: n1-label/);
  assert.deepEqual(doc.all().map(shape => shape.id), ['n1-label']);
});

test('restore validates direct children by id and type and keeps the source order', () => {
  const rect = new Part('n1-rect', 'rect');
  const label = new Part('n1-label', 'text');
  const nested = provider.create('nested', params, factory);
  const style = new Map([['stroke', 'blue']]);
  assert.throws(() => provider.restore('n1', style, '', [rect]), /expected text#n1-label/);
  assert.throws(() => provider.restore('n1', style, '', [new Part('n1-rect', 'text'), label]),
    /expected rect#n1-rect/);
  const restored = provider.restore('n1', style, '', [nested, label, rect]);
  assert.deepEqual(restored.children, [nested, label, rect]);
  assert.equal(restored.attributes().get('stroke'), 'blue');
  attributes.apply(restored, 'label', '完成');
  assert.equal(label.textContent, '完成');
  assert.equal(nested.children[1].textContent, '开始');
});
