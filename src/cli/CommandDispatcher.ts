import type { EditorSession } from '../application/EditorSession.js';
import { Arguments } from '../commands/Arguments.js';
import type { Argument } from '../commands/Argument.js';

export class CommandDispatcher {
  dispatch(tokens: readonly Argument[], session: EditorSession): string[] {
    const name = tokens[0].value;
    const command = session.extensions.commands.get(name);
    if (!command) throw new Error(`unknown command: ${name}`);
    return command.execute(session, new Arguments(tokens.slice(1)));
  }
}
