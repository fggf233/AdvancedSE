import { Composition } from '../src/host/Composition.js';

export const builtins = await new Composition().assemble(['--base']);
