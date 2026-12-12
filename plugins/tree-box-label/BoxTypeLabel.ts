import type { Shape, TreeDecorator } from '../../src/contracts/index.js';

export class BoxTypeLabel implements TreeDecorator {
  readonly name = 'box-type-label';

  suffix(shape: Shape | null): string {
    return shape?.kind === 'box' ? '(box)' : '';
  }
}
