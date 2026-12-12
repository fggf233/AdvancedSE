import type { Shape, ShapeProvider } from '../../src/contracts/index.js';

export class SvgShapeProvider implements ShapeProvider {
  constructor(readonly name: string, private readonly Type: new (id: string) => Shape,
    readonly help: string, private readonly required: readonly string[], private readonly optional?: string) {}

  create(id: string, params: readonly string[]): Shape {
    const n = this.required.length;
    if (params.length < n || params.length > n + Number(!!this.optional)) {
      throw new Error(`invalid arguments for create ${this.name}`);
    }
    const shape = new this.Type(id);
    this.required.forEach((key, i) => shape.set(key, params[i]));
    if (this.optional && params.length > n) shape.set(this.optional, params[n]);
    return shape;
  }

  restore(id: string, attrs: ReadonlyMap<string, string>, text: string, children: readonly Shape[]): Shape {
    const shape = new this.Type(id);
    for (const [name, value] of attrs) shape.set(name, value);
    if (shape.textContent !== null) shape.set('text', text);
    const group = shape.asContainer();
    if (children.length && !group) throw new Error(`unsupported child element in ${shape.label}`);
    if (group) children.forEach(child => group.insert(child));
    return shape;
  }
}
