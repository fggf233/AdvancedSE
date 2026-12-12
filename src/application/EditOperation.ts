import type { Extensions } from '../contracts/index.js';
import type { SvgDocument } from '../domain/SvgDocument.js';
export interface EditOperation {
  perform(document: SvgDocument, extensions: Extensions): { document: SvgDocument; message: string };
  undo(): SvgDocument;
  redo(): SvgDocument;
  readonly description: string;
}
