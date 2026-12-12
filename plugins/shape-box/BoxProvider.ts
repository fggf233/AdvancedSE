import { Numbers, type Shape, type ShapeCreator, type ShapeProvider } from '../../src/contracts/index.js';
import { Box } from './Box.js';

export class BoxProvider implements ShapeProvider {
  readonly name = 'box';
  readonly help = 'create box <id> <x> <y> <w> <h> "title" [in <containerId>]';

  create(id: string, params: readonly string[], factory: ShapeCreator): Box {
    if (params.length !== 5) throw new Error('invalid arguments for create box');
    const x = Numbers.finite(params[0], 'x');
    const y = Numbers.finite(params[1], 'y');
    const width = Numbers.nonnegative(params[2], 'width');
    const height = Numbers.nonnegative(params[3], 'height');
    const frame = factory.create('rect', `${id}-rect`, [...params.slice(0, 4), '#4a90d9']);
    const title = factory.create('text', `${id}-label`, [
      String(x + Math.min(20, width / 2)), String(y + height / 2 + 5), params[4],
    ]);
    return new Box(id, [frame, title]);
  }

  restore(id: string, attributes: ReadonlyMap<string, string>, _text: string, children: readonly Shape[]): Box {
    const box = new Box(id, children);
    for (const [key, value] of attributes) box.set(key, value);
    return box;
  }
}
