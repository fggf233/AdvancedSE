import type { Arguments, Command, EditorSession } from '../../src/contracts/index.js';

interface Action { execute(session: EditorSession): string[] }

/** Each invocation owns a separate undo snapshot. HelpCommand groups the original help lines. */
export class BuiltinCommand implements Command {
  readonly help = '';
  constructor(readonly name: string, private readonly Action: new (args: Arguments) => Action) {}
  execute(session: EditorSession, args: Arguments): string[] {
    return new this.Action(args).execute(session);
  }
}
