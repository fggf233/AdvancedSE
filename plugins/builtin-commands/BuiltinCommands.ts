import type { Plugin, PluginContext } from '../../src/contracts/index.js';
import { BuiltinCommand } from './BuiltinCommand.js';
import { InitCommand } from './InitCommand.js';
import { ReadCommand } from './ReadCommand.js';
import { SaveCommand } from './SaveCommand.js';
import { CanvasCommand } from './CanvasCommand.js';
import { CreateCommand } from './CreateCommand.js';
import { DeleteCommand } from './DeleteCommand.js';
import { MoveCommand } from './MoveCommand.js';
import { ScaleCommand } from './ScaleCommand.js';
import { SetCommand } from './SetCommand.js';
import { GroupCommand } from './GroupCommand.js';
import { UngroupCommand } from './UngroupCommand.js';
import { AddToCommand } from './AddToCommand.js';
import { FrontCommand } from './FrontCommand.js';
import { BackCommand } from './BackCommand.js';
import { TreeCommand } from './TreeCommand.js';
import { ShowCommand } from './ShowCommand.js';
import { HelpCommand } from './HelpCommand.js';
import { UndoCommand } from './UndoCommand.js';
import { RedoCommand } from './RedoCommand.js';

export class BuiltinCommands implements Plugin {
  activate(ctx: PluginContext): void {
    ctx.command(new BuiltinCommand('init', InitCommand));
    ctx.command(new BuiltinCommand('read', ReadCommand));
    ctx.command(new BuiltinCommand('save', SaveCommand));
    ctx.command(new BuiltinCommand('canvas', CanvasCommand));
    ctx.command(new BuiltinCommand('create', CreateCommand));
    ctx.command(new BuiltinCommand('delete', DeleteCommand));
    ctx.command(new BuiltinCommand('move', MoveCommand));
    ctx.command(new BuiltinCommand('scale', ScaleCommand));
    ctx.command(new BuiltinCommand('set', SetCommand));
    ctx.command(new BuiltinCommand('group', GroupCommand));
    ctx.command(new BuiltinCommand('ungroup', UngroupCommand));
    ctx.command(new BuiltinCommand('addto', AddToCommand));
    ctx.command(new BuiltinCommand('front', FrontCommand));
    ctx.command(new BuiltinCommand('back', BackCommand));
    ctx.command(new BuiltinCommand('tree', TreeCommand));
    ctx.command(new BuiltinCommand('show', ShowCommand));
    ctx.command(new BuiltinCommand('help', HelpCommand));
    ctx.command(new BuiltinCommand('undo', UndoCommand));
    ctx.command(new BuiltinCommand('redo', RedoCommand));
  }
}
