import type {
  AttributeHandler, Command, Extensions, Plugin, PluginContext, Shape, ShapeProvider, TreeDecorator,
} from '../contracts/index.js';
import { RegistrationError } from './RegistrationError.js';

const categories = ['shapes', 'commands', 'decorators', 'attributes'] as const;
type Category = typeof categories[number];

export class PluginRegistry implements Extensions {
  private readonly entries = {
    commands: new Map<string, Command>(),
    shapes: new Map<string, ShapeProvider>(),
    decorators: new Map<string, TreeDecorator>(),
    attributes: new Map<string, AttributeHandler>(),
  };
  get commands(): ReadonlyMap<string, Command> { return this.entries.commands; }
  get shapes(): ReadonlyMap<string, ShapeProvider> { return this.entries.shapes; }
  get decorators(): ReadonlyMap<string, TreeDecorator> { return this.entries.decorators; }

  async activate(plugin: Plugin, options: Readonly<Record<string, unknown>>,
    manifest: { name: string; contributes?: unknown }): Promise<void> {
    // Keep the live registry untouched until activation and validation both finish.
    const staged = new Map<string, () => void>();
    let duplicate: RegistrationError | undefined;
    const methods = { commands: ['execute'], shapes: ['create', 'restore'], decorators: ['suffix'], attributes: ['handles', 'apply'] };
    const register = <T extends { readonly name: string }>(category: Category, map: Map<string, T>, value: T) => {
      const name = value.name;
      if (typeof name !== 'string' || !name.trim()) throw new Error('missing registration name');
      const key = category + '/' + name;
      if (map.has(name) || staged.has(key)) {
        duplicate ??= new RegistrationError('duplicate registration: ' + key);
        throw duplicate;
      }
      if (methods[category].some(method => typeof Reflect.get(value, method) !== 'function')) {
        throw new Error('invalid extension: ' + key);
      }
      staged.set(key, () => map.set(name, value));
    };
    const ctx: PluginContext = {
      command: item => register('commands', this.entries.commands, item),
      shape: item => register('shapes', this.entries.shapes, item),
      decorator: item => register('decorators', this.entries.decorators, item),
      attribute: item => register('attributes', this.entries.attributes, item),
    };
    await plugin.activate(ctx, options);
    // Catching a duplicate inside activate cannot turn a partial package into a valid one.
    if (duplicate) throw duplicate;
    const declared = this.declarations(manifest.contributes);
    const actual = [...staged.keys()].sort();
    if (!declared || declared.length !== actual.length || declared.some((key, i) => key !== actual[i])) {
      throw new RegistrationError(`plugin manifest mismatch: ${manifest.name} (declared: ${declared?.join(', ') ?? 'invalid'}, registered: ${actual.join(', ')})`);
    }
    for (const commit of staged.values()) commit();
  }

  private declarations(value: unknown = {}): string[] | undefined {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return;
    const keys = new Set<string>();
    for (const [category, names] of Object.entries(value)) {
      if (!categories.some(c => c === category) || !Array.isArray(names)) return;
      for (const name of names) {
        if (typeof name !== 'string' || !name.trim()) return;
        keys.add(category + '/' + name);
      }
    }
    return [...keys].sort();
  }

  create(type: string, id: string, params: readonly string[]): Shape {
    return this.provider(type).create(id, params, this);
  }

  restore(type: string, id: string, attributes: ReadonlyMap<string, string>, text: string,
    children: readonly Shape[], kind?: string): Shape {
    const provider = this.provider(kind && this.shapes.has(kind) ? kind : type);
    const shape = provider.restore(id, attributes, text, children);
    if (shape.type !== type) throw new Error(`invalid SVG element for ${provider.name}: ${type}`);
    return shape;
  }

  private provider(type: string): ShapeProvider {
    const provider = this.shapes.get(type);
    if (!provider) throw new Error(`unknown shape type: ${type} (is the plugin loaded?)`);
    return provider;
  }

  set(shape: Shape, attr: string, value: string): string | void {
    const matches = [...this.entries.attributes.values()].filter(h => h.handles(shape, attr));
    if (matches.length > 1) throw new Error(`ambiguous attribute: ${attr}`);
    if (matches.length) return matches[0].apply(shape, attr, value);
    shape.set(attr, value);
  }
}
