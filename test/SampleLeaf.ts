import { Shape } from '../src/domain/Shape.js';

export class SampleLeaf extends Shape {
  constructor(id: string, type: string) { super(id, type); }
  override move(): void {}
  override scale(): void {}
  override clone(): SampleLeaf { return new SampleLeaf(this.id, this.type); }
}
