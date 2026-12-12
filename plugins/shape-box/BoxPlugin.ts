import type { Plugin, PluginContext } from '../../src/contracts/index.js';
import { BoxAttributes } from './BoxAttributes.js';
import { BoxProvider } from './BoxProvider.js';

export class BoxPlugin implements Plugin {
  activate(ctx: PluginContext): void {
    ctx.shape(new BoxProvider());
    ctx.attribute(new BoxAttributes());
  }
}
