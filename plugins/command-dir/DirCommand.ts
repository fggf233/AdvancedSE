import type { Arguments, Command, EditorSession } from '../../src/contracts/index.js';
import type { DirectoryEntry, DirectoryReader } from './DirectoryReader.js';

export class DirCommand implements Command {
  readonly name = 'dir';
  readonly help = 'dir';

  constructor(private readonly reader: DirectoryReader) {}

  execute(_session: EditorSession, args: Arguments): string[] {
    args.count(0);
    const path = process.cwd();
    let entries: readonly DirectoryEntry[];
    try {
      entries = this.reader.list(path);
    } catch {
      throw new Error(`cannot read directory: ${path}`);
    }

    const groups: Record<DirectoryEntry['kind'], string[]> = { directory: [], file: [], other: [] };
    for (const { name, kind } of entries) {
      if (name !== '.' && name !== '..') groups[kind].push(name);
    }
    const lines = [
      ...groups.directory.sort().map(name => `[DIR]  ${name}`),
      ...groups.file.sort().map(name => `[FILE]  ${name}`),
      ...groups.other.sort().map(name => `[OTHER]  ${name}`),
    ];
    return lines.length ? lines : ['(empty directory)'];
  }
}
