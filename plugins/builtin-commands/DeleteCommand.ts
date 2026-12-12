import { EditCommand, type SvgDocument, type Arguments } from '../../src/contracts/index.js';
export class DeleteCommand extends EditCommand {
  constructor(private readonly args: Arguments) { super(); }
  protected override apply(document: SvgDocument): string {
    this.args.count(1);
    const shape = document.find(this.args.text(0));
    document.delete(shape.id);
    return `${shape.label} deleted`;
  }
}
