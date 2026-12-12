import type { Context } from '@deepseek-ai/cordis';
import { defineTool, ToolArgsError } from '@deepseek-ai/dsh-tools';
import { SvgInspector } from './SvgInspector.js';

export const name = 'dsh-svg-inspector';
export const inject = ['tools'];

export function apply(ctx: Context): void {
  const inspector = new SvgInspector();
  ctx.tools.register(defineTool({
    name: 'inspect_svg',
    description: 'Check an SVG for the CLI editor before editing. Count elements and flag missing or duplicate IDs, unsupported tags and incomplete box groups. Read only.',
    parameters: {
      svg: { type: 'string', required: true, description: 'Complete SVG XML source. File paths and URLs are unsupported.' },
    },
    output: {
      schema: {
        type: 'object', additionalProperties: false,
        properties: {
          width: { type: 'string', required: true },
          height: { type: 'string', required: true },
          total: { type: 'integer', required: true, description: 'All elements below the SVG root, including groups.' },
          tags: {
            type: 'array', required: true,
            items: {
              type: 'object', additionalProperties: false,
              properties: {
                tag: { type: 'string', required: true },
                count: { type: 'integer', required: true },
              },
            },
          },
          issueCount: { type: 'integer', required: true },
          issues: { type: 'array', required: true, items: { type: 'string' }, description: 'First 20 findings in document order.' },
        },
      },
      render: (_args, value) => [{ type: 'text', text: JSON.stringify(value) }],
    },
    isConcurrencySafe: () => true,
    async execute({ svg }, exec) {
      exec.signal.throwIfAborted();
      try {
        return inspector.inspect(svg);
      } catch (error) {
        if (error instanceof SyntaxError) throw new ToolArgsError([error.message]);
        throw error;
      }
    },
  }));
}
