import { type Arguments, type EditorSession } from '../../src/contracts/index.js';
export class HelpCommand {
  constructor(private readonly args: Arguments) {}
  execute(session: EditorSession): string[] {
    this.args.count(0);
    return [
      'init [w] [h] | read <file.svg> | save [file.svg] | canvas [w h]',
      ...Array.from(session.extensions.shapes.values(), provider => provider.help),
      'delete <id> | move <id> <dx> <dy> | scale <id> <factor>',
      'set <id> <attr> <value>',
      '  attrs: fill, stroke, stroke-width, geometry attributes, text (text only)',
      'group <newGid> <id1> <id2>... | ungroup <gid> | addto <gid> <id>',
      'front <id> | back <id> | tree [id] | show <id> | help | undo | redo',
      ...Array.from(session.extensions.commands.values(), command => command.help).filter(Boolean),
      '# begins a comment line. Quote arguments containing spaces. EOF/Ctrl+C exits.',
    ];
  }
}
