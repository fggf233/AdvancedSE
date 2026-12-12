import { EditCommand, type SvgDocument, type Arguments, type Extensions } from '../../src/contracts/index.js';
export class CreateCommand extends EditCommand {
  constructor(private readonly args: Arguments) { super(); }
  protected override apply(document: SvgDocument, extensions: Extensions): string {
    const { args, parent } = this.args.withParent();
    args.count(2, Infinity);
    const shape = extensions.create(args.text(0), args.text(1), args.values(2));
    document.add(shape, parent);
    return `${shape.creationMessage}${parent ? ` in g#${parent}` : ''}`;
  }
}
