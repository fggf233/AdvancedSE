import type { Arguments, Command, EditorSession } from '../../src/contracts/index.js';

export class StatsCommand implements Command {
  readonly name = 'stats';
  readonly help = 'stats';

  execute(session: EditorSession, args: Arguments): string[] {
    args.count(0);
    const counts = new Map<string, number>();
    let containers = 0;
    let total = 0;
    for (const shape of session.document.all()) {
      if (shape.asContainer()) {
        containers++;
      } else {
        counts.set(shape.type, (counts.get(shape.type) ?? 0) + 1);
        total++;
      }
    }
    const fields = Array.from(counts, ([type, count]) => `${type}: ${count}`);
    fields.push(`(total ${total}, containers ${containers})`);
    return [fields.join('  ')];
  }
}
