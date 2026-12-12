import type { TreeDecorator } from '../contracts/index.js';
import type { Shape } from '../domain/Shape.js';
import type { SvgDocument } from '../domain/SvgDocument.js';

export class TreeView {
  constructor(private readonly decorators: readonly TreeDecorator[] = [], private readonly baseline?: SvgDocument) {}

  render(document: SvgDocument, id?: string): string[] {
    const lines: string[] = [];
    const visit = (node: Shape | null, prefix: string, branch: string): void => {
      const title = node ? node.describe() : `svg (${document.width}x${document.height})`;
      const tags = this.decorators.map(d => d.suffix(node, document, this.baseline ?? document)).filter(Boolean);
      lines.push(prefix + branch + [title, ...tags].join(' '));
      const indent = branch === '' ? '' : branch === '├── ' ? '│   ' : '    ';
      const children = node ? node.children : document.children;
      children.forEach((child, i) => visit(child, prefix + indent, i === children.length - 1 ? '└── ' : '├── '));
    };
    visit(id === undefined ? null : document.find(id), '', '');
    return lines;
  }
}
