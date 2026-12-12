import { type Arguments, type EditorSession, TreeView } from '../../src/contracts/index.js';
export class TreeCommand {
  constructor(private readonly args: Arguments) {}
  execute(session: EditorSession): string[] {
    this.args.count(0, 1);
    return new TreeView([...session.extensions.decorators.values()], session.baseline).render(session.document, this.args.length ? this.args.text(0) : undefined);
  }
}
