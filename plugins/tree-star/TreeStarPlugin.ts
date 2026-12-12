import type { Plugin, PluginContext } from '../../src/contracts/index.js';
import { ModifiedStar } from './ModifiedStar.js';

export class TreeStarPlugin implements Plugin {
  activate(ctx: PluginContext): void {
    ctx.decorator(new ModifiedStar());
  }
}
