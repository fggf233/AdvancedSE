import { type Arguments, type EditorSession } from '../../src/contracts/index.js';
export class ReadCommand {
  constructor(private readonly args: Arguments) {}
  execute(session: EditorSession): string[] {
    this.args.count(1); return session.read(this.args.text(0));
  }
}
