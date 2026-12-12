import { EditCommand, type SvgDocument, type Arguments } from '../../src/contracts/index.js';
export class GroupCommand extends EditCommand {
  constructor(private readonly args: Arguments) { super(); }
  protected override apply(document: SvgDocument): string {
    this.args.count(2, Infinity);
    document.group(this.args.text(0), this.args.values(1));
    return `g#${this.args.text(0)} created with ${this.args.length - 1} children`;
  }
}
