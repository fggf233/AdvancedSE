import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BoxTypeLabel } from '../plugins/tree-box-label/index.js';
import { ModifiedStar } from '../plugins/tree-star/index.js';
import { Group } from '../src/domain/Group.js';
import { SvgDocument } from '../src/domain/SvgDocument.js';
import { SampleLeaf } from './SampleLeaf.js';

test('modified-star follows edit, save, edit, undo and redo snapshots', () => {
  const star = new ModifiedStar();
  let doc = new SvgDocument();
  let baseline = doc.clone();
  const marks = () => [null, ...doc.all()].map(node => star.suffix(node, doc, baseline));
  assert.deepEqual(marks(), ['']);
  doc.add(new Group('outer'));
  doc.add(new Group('inner'), 'outer');
  doc.add(new SampleLeaf('left', 'rect'), 'inner');
  doc.add(new SampleLeaf('right', 'rect'), 'inner');
  assert.deepEqual(marks(), ['*', '*', '*', '*', '*']);
  baseline = doc.clone();
  assert.deepEqual(marks(), ['', '', '', '', '']);
  const before = doc.clone();
  doc.find('left').set('fill', 'red');
  assert.deepEqual(marks(), ['*', '*', '*', '*', '']);
  const after = doc;
  doc = before;
  assert.deepEqual(marks(), ['', '', '', '', '']);
  doc = after;
  assert.deepEqual(marks(), ['*', '*', '*', '*', '']);
});

test('canvas changes only mark the root, sibling order and deletion mark their container', () => {
  const star = new ModifiedStar();
  const doc = new SvgDocument();
  doc.add(new Group('items'));
  doc.add(new Group('a'), 'items');
  doc.add(new Group('b'), 'items');
  const baseline = doc.clone();
  const marks = () => [null, ...doc.all()].map(node => star.suffix(node, doc, baseline));
  doc.resize(900, 600);
  assert.deepEqual(marks(), ['*', '', '', '']);
  doc.resize(baseline.width, baseline.height);
  doc.front('a');
  assert.deepEqual(marks(), ['*', '*', '', '']);
  doc.back('a');
  assert.deepEqual(marks(), ['', '', '', '']);
  doc.delete('a');
  assert.deepEqual(marks(), ['*', '*', '']);
});

test('modified-star compares text and attribute values, ignoring attribute order', () => {
  const star = new ModifiedStar();
  const doc = new SvgDocument();
  const baseline = new SvgDocument();
  const label = new SampleLeaf('title', 'text');
  const original = new SampleLeaf('title', 'text');
  doc.add(label);
  baseline.add(original);
  label.set('fill', 'red');
  label.set('stroke', 'black');
  original.set('stroke', 'black');
  original.set('fill', 'red');
  const mark = () => star.suffix(label, doc, baseline);
  assert.equal(mark(), '');
  label.set('fill', 'blue');
  assert.equal(mark(), '*');
  label.set('fill', 'red');
  assert.equal(mark(), '');
  Object.defineProperty(label, 'textContent', { value: 'edited' });
  assert.equal(mark(), '*');
});

test('moving an item between groups marks it and both affected branches', () => {
  const star = new ModifiedStar();
  const doc = new SvgDocument();
  doc.add(new Group('left'));
  doc.add(new Group('right'));
  doc.add(new Group('item'), 'left');
  const baseline = doc.clone();
  doc.addTo('right', 'item');
  assert.deepEqual([null, ...doc.all()].map(node => star.suffix(node, doc, baseline)), ['*', '*', '*', '*']);
});

test('box-type-label uses the kind, never a group ID or a child ID', () => {
  const label = new BoxTypeLabel();
  const box = Object.defineProperty(new Group('n1'), 'kind', { value: 'box' });
  assert.equal(label.suffix(null), '');
  assert.equal(label.suffix(new Group('box')), '');
  assert.equal(label.suffix(new SampleLeaf('n1-rect', 'rect')), '');
  assert.equal(label.suffix(box), '(box)');
});
