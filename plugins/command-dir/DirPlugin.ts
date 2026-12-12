import type { Plugin, PluginContext } from '../../src/contracts/index.js';
import { DirCommand } from './DirCommand.js';
import { NodeDirectoryAdapter } from './NodeDirectoryAdapter.js';

export class DirPlugin implements Plugin {
  activate(ctx: PluginContext): void {
    ctx.command(new DirCommand(new NodeDirectoryAdapter()));
  }
}
