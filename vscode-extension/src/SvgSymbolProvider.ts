import * as vscode from 'vscode';
import { SvgOutline, type OutlineNode } from './SvgOutline';

export class SvgSymbolProvider implements vscode.DocumentSymbolProvider {
  private readonly outline = new SvgOutline();

  provideDocumentSymbols(document: vscode.TextDocument): vscode.DocumentSymbol[] {
    const symbol = (node: OutlineNode): vscode.DocumentSymbol => {
      const range = new vscode.Range(document.positionAt(node.start), document.positionAt(node.end));
      const selection = new vscode.Range(document.positionAt(node.start + 1),
        document.positionAt(node.start + 1 + node.tagLength));
      const kind = node.children.length ? vscode.SymbolKind.Namespace : vscode.SymbolKind.Object;
      const item = new vscode.DocumentSymbol(node.name, '', kind, range, selection);
      item.children = node.children.map(symbol);
      return item;
    };
    return this.outline.parse(document.getText()).map(symbol);
  }
}
