import { Group, type Shape } from '../../src/contracts/index.js';

export class Box extends Group {
  private readonly frame: Shape;
  private readonly title: Shape;

  constructor(id: string, children: readonly Shape[]) {
    super(id);
    const part = (suffix: string, type: string): Shape => {
      const child = children.find(node => node.id === `${id}-${suffix}`);
      if (child?.type !== type) throw new Error(`invalid box ${id}: expected ${type}#${id}-${suffix}`);
      return child;
    };
    this.frame = part('rect', 'rect');
    this.title = part('label', 'text');
    children.forEach(child => this.insert(child));
  }

  override get kind(): string { return 'box'; }
  override get creationMessage(): string {
    return `box#${this.id} created (${this.label} + ${this.frame.label} + ${this.title.label})`;
  }

  setFill(value: string): void { this.frame.set('fill', value); }
  setLabel(value: string): void { this.title.set('text', value); }

  override remove(shape: Shape): number {
    if (shape === this.frame || shape === this.title) {
      throw new Error(`cannot remove required box part: ${shape.id}`);
    }
    return super.remove(shape);
  }

  override assertCanUngroup(): void {
    throw new Error(`cannot ungroup composite shape: ${this.id}`);
  }

  override clone(): Box {
    const copy = new Box(this.id, this.children.map(child => child.clone()));
    this.copyInto(copy);
    return copy;
  }
}
