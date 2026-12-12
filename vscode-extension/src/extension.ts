import * as vscode from 'vscode';
import { SvgFileDecoration } from './SvgFileDecoration';

export function activate(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.window.registerFileDecorationProvider(new SvgFileDecoration()),
  );
}
