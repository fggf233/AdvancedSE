import { type Arguments, type EditorSession } from '../../src/contracts/index.js';
export class UndoCommand {
  constructor(private readonly args: Arguments) {}
  execute(session: EditorSession): string[] {
    this.args.count(0); return session.undo();
  }
}
