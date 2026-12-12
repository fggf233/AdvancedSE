import { EditCommand, type SvgDocument, type Arguments } from '../../src/contracts/index.js';
export class BackCommand extends EditCommand {
  constructor(private readonly args: Arguments) { super(); }
  protected override apply(document: SvgDocument): string {
    this.args.count(1); document.back(this.args.text(0));
    return `${document.find(this.args.text(0)).label} sent to back`;
  }
}
