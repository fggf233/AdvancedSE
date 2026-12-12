const {test} = require('node:test');
const assert = require('node:assert/strict');
const {SvgOutline} = require('../dist/SvgOutline');
const parser = new SvgOutline();

test('nested groups, unlabelled element and exact UTF-16 offsets', () => {
  const xml = '<svg>\r\n<!-- 中文 🧩 --><g id="a"><g><rect id="x" data-note=">"/></g><text>T</text></g></svg>';
  const [root] = parser.parse(xml);
  const group = root.children[0];
  assert.equal(group.name, 'g#a');
  assert.deepEqual(group.children.map(n => n.name), ['g', 'text']);
  const rect = group.children[0].children[0];
  assert.equal(rect.name, 'rect#x');
  assert.equal(xml.slice(rect.start, rect.end), '<rect id="x" data-note=">"/>');
  assert.equal(xml.slice(group.start, group.end), xml.slice(xml.indexOf('<g'), -6));
});

test('edit, incomplete XML and correction replace the prior outline', () => {
  const xml = '<svg><circle id="one"/></svg>';
  assert.equal(parser.parse(xml)[0].children[0].name, 'circle#one');
  assert.deepEqual(parser.parse('<svg><circle'), []);
  assert.equal(parser.parse(xml.replace('one', 'two'))[0].children[0].name, 'circle#two');
});
