import { type Arguments, type EditorSession } from '../../src/contracts/index.js';
export class ShowCommand {
  constructor(private readonly args: Arguments) {}
  execute(session: EditorSession): string[] {
    this.args.count(1); const shape = session.document.find(this.args.text(0)); return [`${shape.label}  parent=${session.document.parentLabel(shape)}`, `  ${shape.describe().slice(shape.label.length).trim()}`];
  }
}
