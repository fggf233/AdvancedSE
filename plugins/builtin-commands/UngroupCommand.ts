import { EditCommand, type SvgDocument, type Arguments } from '../../src/contracts/index.js';
export class UngroupCommand extends EditCommand {
  constructor(private readonly args: Arguments) { super(); }
  protected override apply(document: SvgDocument): string {
    this.args.count(1); document.ungroup(this.args.text(0));
    return `g#${this.args.text(0)} ungrouped`;
  }
}
