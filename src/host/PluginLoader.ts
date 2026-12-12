import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { Plugin } from '../contracts/index.js';
import type { PluginRegistry } from '../registry/PluginRegistry.js';
import { RegistrationError } from '../registry/RegistrationError.js';

interface Entry {
  module: string;
  enabled?: boolean;
  options?: Readonly<Record<string, unknown>>;
}

export class PluginLoader {
  constructor(private readonly registry: PluginRegistry,
    private readonly report: (message: string) => void = console.log) {}

  async load(module: string, loadPlugin: () => Promise<Plugin>,
    options: Readonly<Record<string, unknown>> = {}): Promise<void> {
    const project = createRequire(new URL('../../../package.json', import.meta.url));
    await this.install(project, { module, options }, loadPlugin);
  }

  async loadConfig(file: string): Promise<void> {
    let entries: Entry[];
    try {
      entries = JSON.parse(readFileSync(file, 'utf8')).plugins;
      // Validate the entire list before any plugin can modify the registry.
      if (!Array.isArray(entries) || !entries.every(entry => this.valid(entry))) {
        throw new Error('invalid plugin list');
      }
    } catch {
      this.report('error: invalid plugin config');
      return;
    }
    const fromConfig = createRequire(resolve(file));
    for (const entry of entries) {
      if (entry.enabled !== false) await this.install(fromConfig, entry);
    }
  }

  private valid(entry: Entry): boolean {
    return typeof entry?.module === 'string' && entry.module.trim().length > 0
      && (entry.enabled === undefined || typeof entry.enabled === 'boolean')
      && (entry.options === undefined || (entry.options !== null &&
          typeof entry.options === 'object' && !Array.isArray(entry.options)));
  }

  private async install(from: NodeJS.Require, { module, options = {} }: Entry,
    loadPlugin?: () => Promise<Plugin>): Promise<void> {
    let name = module;
    try {
      // Only a failure to resolve this entry is a missing plugin. Its own
      // imports may also throw MODULE_NOT_FOUND when evaluated later.
      let entry: string;
      try {
        entry = from.resolve(module);
      } catch (error) {
        if ((error as NodeJS.ErrnoException).code !== 'MODULE_NOT_FOUND') throw error;
        this.report(`error: plugin not found: ${module}`);
        return;
      }
      const manifest = this.manifest(from, module, entry);
      name = manifest.name;
      const plugin = loadPlugin ? await loadPlugin() : (await import(pathToFileURL(entry).href)).default;
      if (plugin === undefined) {
        this.report(`error: plugin has no default export: ${module}`);
        return;
      }
      await this.registry.activate(plugin, options, manifest);
    } catch (error) {
      const reason = (error instanceof Error ? error.message : String(error)).replace(/[\r\n]+/g, ' ');
      this.report(error instanceof RegistrationError ? `error: ${reason}`
        : `error: plugin failed to activate: ${name} (${reason})`);
    }
  }

  private manifest(from: NodeJS.Require, module: string, entry: string): { name: string; contributes?: unknown } {
    let file: string;
    try {
      // A local package can put its compiled entry outside its own folder.
      file = from.resolve(`${module}/package.json`);
    } catch {
      // An exports map can hide the manifest. A nested package.json may
      // only select the module format of dist/esm, so look for the package root.
      const candidate = from.resolve.paths(module)?.map(root => join(root, module, 'package.json')).find(existsSync);
      if (candidate) return this.readManifest(candidate);
      let folder = dirname(entry);
      while (!existsSync(join(folder, 'package.json'))) {
        if (folder === dirname(folder)) throw new Error('missing package.json');
        folder = dirname(folder);
      }
      file = join(folder, 'package.json');
    }
    return this.readManifest(file);
  }

  private readManifest(file: string): { name: string; contributes?: unknown } {
    const manifest = JSON.parse(readFileSync(file, 'utf8'));
    if (typeof manifest?.name !== 'string' || !manifest.name.trim()) throw new Error('missing plugin name');
    return manifest;
  }
}
