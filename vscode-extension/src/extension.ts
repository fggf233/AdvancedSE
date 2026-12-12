import * as vscode from 'vscode';
import { SvgFileDecoration } from './SvgFileDecoration';
import { SvgSymbolProvider } from './SvgSymbolProvider';

export function activate(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.window.registerFileDecorationProvider(new SvgFileDecoration()),
    vscode.languages.registerDocumentSymbolProvider({ pattern: '**/*.[sS][vV][gG]' }, new SvgSymbolProvider()),
  );
}
