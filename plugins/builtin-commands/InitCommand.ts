import { type Arguments, type EditorSession } from '../../src/contracts/index.js';
export class InitCommand {
  constructor(private readonly args: Arguments) {}
  execute(session: EditorSession): string[] {
    this.args.count(0, 2); return session.init(this.args.length > 0 ? this.args.number(0) : 800, this.args.length > 1 ? this.args.number(1) : 600);
  }
}
