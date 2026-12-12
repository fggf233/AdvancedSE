import { EditCommand, type SvgDocument, type Arguments, type Extensions } from '../../src/contracts/index.js';
export class SetCommand extends EditCommand {
  constructor(private readonly args: Arguments) { super(); }
  protected override apply(document: SvgDocument, extensions: Extensions): string {
    this.args.count(3);
    const shape = document.find(this.args.text(0));
    return extensions.set(shape, this.args.text(1), this.args.text(2)) ??
      `${shape.label} updated: ${this.args.text(1)}=${JSON.stringify(this.args.text(2))}`;
  }
}
