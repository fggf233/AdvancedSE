import { type Arguments, type EditorSession } from '../../src/contracts/index.js';
export class CanvasCommand {
  constructor(private readonly args: Arguments) {}
  execute(session: EditorSession): string[] {
    this.args.count(0, 2); if (this.args.length === 1) throw new Error('canvas requires both width and height'); return session.canvas(this.args.length ? this.args.number(0) : undefined, this.args.length ? this.args.number(1) : undefined);
  }
}
