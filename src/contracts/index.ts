import type { Shape } from '../domain/Shape.js';
import type { SvgDocument } from '../domain/SvgDocument.js';
import type { EditorSession } from '../application/EditorSession.js';
import type { Arguments } from '../commands/Arguments.js';

export { Shape } from '../domain/Shape.js';
export { GeometryShape } from '../domain/GeometryShape.js';
export { Group } from '../domain/Group.js';
export { SvgDocument } from '../domain/SvgDocument.js';
export { Numbers } from '../domain/Numbers.js';
export { EditorSession } from '../application/EditorSession.js';
export { TreeView } from '../application/TreeView.js';
export { EditCommand } from '../commands/EditCommand.js';
export { Argument } from '../commands/Argument.js';
export { Arguments } from '../commands/Arguments.js';

export interface ShapeCreator {
  create(type: string, id: string, params: readonly string[]): Shape;
}

export interface ShapeProvider {
  readonly name: string;
  readonly help: string;
  create(id: string, params: readonly string[], factory: ShapeCreator): Shape;
  /** Adopt the decoded children in source order, or reject the whole import. */
  restore(id: string, attributes: ReadonlyMap<string, string>, text: string, children: readonly Shape[]): Shape;
}

export interface Command {
  readonly name: string;
  readonly help: string;
  execute(session: EditorSession, args: Arguments): string[];
}

export interface TreeDecorator {
  readonly name: string;
  /** The root is null. Return an empty string to omit the tag. */
  suffix(shape: Shape | null, document: SvgDocument, baseline: SvgDocument): string;
}

export interface AttributeHandler {
  readonly name: string;
  /** Pure predicate. Exactly one match may change the working copy. */
  handles(shape: Shape, attr: string): boolean;
  apply(shape: Shape, attr: string, value: string): string | void;
}

export interface PluginContext {
  command(value: Command): void;
  shape(value: ShapeProvider): void;
  decorator(value: TreeDecorator): void;
  attribute(value: AttributeHandler): void;
}

export interface Plugin {
  activate(ctx: PluginContext, options: Readonly<Record<string, unknown>>): void | Promise<void>;
}

export interface Extensions extends ShapeCreator {
  readonly commands: ReadonlyMap<string, Command>;
  readonly shapes: ReadonlyMap<string, ShapeProvider>;
  readonly decorators: ReadonlyMap<string, TreeDecorator>;
  set(shape: Shape, attr: string, value: string): string | void;
}
