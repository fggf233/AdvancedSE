import type { Shape, SvgDocument, TreeDecorator } from '../../src/contracts/index.js';

export class ModifiedStar implements TreeDecorator {
  readonly name = 'modified-star';
  private snapshot?: SvgDocument;
  private saved = new Map<string, Shape>();

  suffix(shape: Shape | null, document: SvgDocument, baseline: SvgDocument): string {
    if (!shape) {
      const same = document.width === baseline.width && document.height === baseline.height
        && this.sameChildren(document.children, baseline.children);
      return same ? '' : '*';
    }
    // init, read and save each replace the immutable baseline.
    if (this.snapshot !== baseline) {
      this.saved = new Map(baseline.all().map(node => [node.id, node]));
      this.snapshot = baseline;
    }
    return this.sameShape(shape, this.saved.get(shape.id)) ? '' : '*';
  }

  private sameShape(node: Shape, saved?: Shape): boolean {
    if (!saved || node.id !== saved.id || node.type !== saved.type || node.kind !== saved.kind
      || node.textContent !== saved.textContent || node.parent?.id !== saved.parent?.id) return false;
    const current = node.attributes();
    const original = saved.attributes();
    if (current.size !== original.size) return false;
    for (const [key, value] of current) {
      if (original.get(key) !== value) return false;
    }
    return this.sameChildren(node.children, saved.children);
  }

  private sameChildren(nodes: readonly Shape[], saved: readonly Shape[]): boolean {
    return nodes.length === saved.length && nodes.every((node, i) => this.sameShape(node, saved[i]));
  }
}
