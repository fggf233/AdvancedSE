import { EditCommand, type SvgDocument, type Arguments } from '../../src/contracts/index.js';
export class AddToCommand extends EditCommand {
  constructor(private readonly args: Arguments) { super(); }
  protected override apply(document: SvgDocument): string {
    this.args.count(2); document.addTo(this.args.text(0), this.args.text(1));
    return `${document.find(this.args.text(1)).label} moved into g#${this.args.text(0)}`;
  }
}
