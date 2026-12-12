import { EditCommand, type SvgDocument, type Arguments } from '../../src/contracts/index.js';
export class FrontCommand extends EditCommand {
  constructor(private readonly args: Arguments) { super(); }
  protected override apply(document: SvgDocument): string {
    this.args.count(1); document.front(this.args.text(0));
    return `${document.find(this.args.text(0)).label} brought to front`;
  }
}
