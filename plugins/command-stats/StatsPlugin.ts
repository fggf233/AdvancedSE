import type { Plugin, PluginContext } from '../../src/contracts/index.js';
import { StatsCommand } from './StatsCommand.js';

export class StatsPlugin implements Plugin {
  activate(ctx: PluginContext): void {
    ctx.command(new StatsCommand());
  }
}
