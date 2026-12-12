import { PluginRegistry } from '../registry/PluginRegistry.js';
import { PluginLoader } from './PluginLoader.js';

export class Composition {
  async assemble(args: readonly string[]): Promise<PluginRegistry> {
    const registry = new PluginRegistry();
    const loader = new PluginLoader(registry);
    await loader.load('./plugins/builtin-shapes', async () => (await import('../../plugins/builtin-shapes/index.js')).default);
    await loader.load('./plugins/builtin-commands', async () => (await import('../../plugins/builtin-commands/index.js')).default);
    if (args[0] === '--config') {
      await loader.loadConfig(args[1] ?? '');
    } else if (args.length === 0) {
      await loader.load('./plugins/command-stats', async () => (await import('../../plugins/command-stats/index.js')).default);
      await loader.load('./plugins/command-dir', async () => (await import('../../plugins/command-dir/index.js')).default);
      await loader.load('./plugins/shape-box', async () => (await import('../../plugins/shape-box/index.js')).default);
      await loader.load('./plugins/tree-box-label', async () => (await import('../../plugins/tree-box-label/index.js')).default);
      await loader.load('./plugins/tree-star', async () => (await import('../../plugins/tree-star/index.js')).default);
    } else if (args[0] !== '--base') {
      console.log('error: expected --base or --config <file>');
    }
    return registry;
  }
}
