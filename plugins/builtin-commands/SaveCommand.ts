import { type Arguments, type EditorSession } from '../../src/contracts/index.js';
export class SaveCommand {
  constructor(private readonly args: Arguments) {}
  execute(session: EditorSession): string[] {
    this.args.count(0, 1); return session.save(this.args.length ? this.args.text(0) : undefined);
  }
}
