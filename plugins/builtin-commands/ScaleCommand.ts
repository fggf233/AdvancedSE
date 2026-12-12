import { EditCommand, type SvgDocument, type Arguments } from '../../src/contracts/index.js';
export class ScaleCommand extends EditCommand {
  constructor(private readonly args: Arguments) { super(); }
  protected override apply(document: SvgDocument): string {
    this.args.count(2);
    const shape = document.find(this.args.text(0)), factor = this.args.number(1);
    shape.scale(factor);
    return `${shape.label} scaled by ${factor}`;
  }
}
