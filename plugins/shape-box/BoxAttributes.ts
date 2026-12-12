import type { AttributeHandler, Shape } from '../../src/contracts/index.js';
import { Box } from './Box.js';

export class BoxAttributes implements AttributeHandler {
  readonly name = 'box-attributes';

  handles(shape: Shape, attr: string): boolean {
    return shape instanceof Box && (attr === 'fill' || attr === 'label');
  }

  apply(shape: Shape, attr: string, value: string): string {
    if (shape instanceof Box && attr === 'fill') {
      shape.setFill(value);
      return `box#${shape.id} fill propagated to ${shape.id}-rect`;
    }
    if (shape instanceof Box && attr === 'label') {
      shape.setLabel(value);
      return `box#${shape.id} label updated: ${JSON.stringify(value)}`;
    }
    throw new Error(`unknown attribute: ${attr}`);
  }
}
