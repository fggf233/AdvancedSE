import { EditCommand, type SvgDocument, type Arguments } from '../../src/contracts/index.js';
export class MoveCommand extends EditCommand {
  constructor(private readonly args: Arguments) { super(); }
  protected override apply(document: SvgDocument): string {
    this.args.count(3);
    const shape = document.find(this.args.text(0));
    const dx = this.args.number(1), dy = this.args.number(2);
    shape.move(dx, dy);
    return `${shape.kind ?? shape.type}#${shape.id} moved by (${dx},${dy})`;
  }
}
