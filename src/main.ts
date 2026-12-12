import { EditorSession } from './application/EditorSession.js';
import { FileDocumentStore } from './infrastructure/FileDocumentStore.js';
import { CommandRunner } from './cli/CommandRunner.js';
import { Repl } from './cli/Repl.js';
import { Composition } from './host/Composition.js';
import { SvgCodec } from './infrastructure/SvgCodec.js';

const registry = await new Composition().assemble(process.argv.slice(2));
const session = new EditorSession(new FileDocumentStore(new SvgCodec(registry)), registry);
await new Repl(new CommandRunner(session)).start();
