import { SaxesParser } from 'saxes';

export interface OutlineNode {
  name: string;
  start: number;
  end: number;
  tagLength: number;
  children: OutlineNode[];
}

export class SvgOutline {
  parse(source: string): OutlineNode[] {
    const parser = new SaxesParser({ xmlns: false });
    const roots: OutlineNode[] = [];
    const stack: OutlineNode[] = [];
    parser.on('opentag', tag => {
      // XML forbids literal '<' in attribute values. Offsets are UTF-16, like positionAt.
      const start = source.lastIndexOf('<', parser.position - 1);
      const node: OutlineNode = {
        name: tag.attributes.id ? tag.name + '#' + tag.attributes.id : tag.name,
        tagLength: tag.name.length, start, end: parser.position, children: [],
      };
      (stack.at(-1)?.children ?? roots).push(node);
      stack.push(node);
    });
    parser.on('closetag', () => { stack.pop()!.end = parser.position; });
    try {
      parser.write(source).close();
      return roots;
    } catch {
      // A later edit will request a fresh parse of the whole buffer.
      return [];
    }
  }
}
