import type { Plugin, PluginContext } from '../../src/contracts/index.js';
import { BoxTypeLabel } from './BoxTypeLabel.js';

export class TreeBoxLabelPlugin implements Plugin {
  activate(ctx: PluginContext): void {
    ctx.decorator(new BoxTypeLabel());
  }
}
