import { Group, type Plugin, type PluginContext } from '../../src/contracts/index.js';
import { SvgShapeProvider } from './SvgShapeProvider.js';
import { Rect } from './Rect.js';
import { Circle } from './Circle.js';
import { Ellipse } from './Ellipse.js';
import { Line } from './Line.js';
import { Text } from './Text.js';

export class BuiltinShapes implements Plugin {
  activate(ctx: PluginContext): void {
    ctx.shape(new SvgShapeProvider('rect', Rect, 'create rect <id> <x> <y> <w> <h> [fill] [in <containerId>]',
      ['x', 'y', 'width', 'height'], 'fill'));
    ctx.shape(new SvgShapeProvider('circle', Circle, 'create circle <id> <cx> <cy> <r> [fill] [in <containerId>]',
      ['cx', 'cy', 'r'], 'fill'));
    ctx.shape(new SvgShapeProvider('ellipse', Ellipse, 'create ellipse <id> <cx> <cy> <rx> <ry> [fill] [in <containerId>]',
      ['cx', 'cy', 'rx', 'ry'], 'fill'));
    ctx.shape(new SvgShapeProvider('line', Line, 'create line <id> <x1> <y1> <x2> <y2> [stroke] [in <containerId>]',
      ['x1', 'y1', 'x2', 'y2'], 'stroke'));
    ctx.shape(new SvgShapeProvider('text', Text, 'create text <id> <x> <y> "content" [in <containerId>]',
      ['x', 'y', 'text']));
    ctx.shape(new SvgShapeProvider('g', Group, 'create g <id> [in <containerId>]',
      []));
  }
}
