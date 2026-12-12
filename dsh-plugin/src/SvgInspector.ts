import { DOMParser, onWarningStopParsing, ParseError, type Element } from '@xmldom/xmldom';

export class SvgInspector {
  private readonly namespace = 'http://www.w3.org/2000/svg';
  private readonly supported = new Set(['rect', 'circle', 'ellipse', 'line', 'text', 'g']);

  inspect(source: string) {
    const root = this.parse(source);
    const counts = new Map<string, number>();
    const ids = new Map<string, number>();
    const rootId = root.getAttribute('id');
    if (rootId) ids.set(rootId, root.lineNumber!);
    const issues: string[] = [];
    const elements = root.getElementsByTagName('*');
    for (const element of elements) {
      const tag = element.localName ?? element.tagName;
      const line = element.lineNumber!;
      const id = element.getAttribute('id');
      counts.set(tag, (counts.get(tag) ?? 0) + 1);
      if (!this.supported.has(tag) || (element.namespaceURI && element.namespaceURI !== this.namespace)) {
        issues.push(`Line ${line}: <${element.tagName}> is outside the CLI shape set.`);
      }
      if (!id) {
        issues.push(`Line ${line}: <${tag}> has no id. The CLI will assign one.`);
        continue;
      }
      if (ids.has(id)) {
        issues.push(`Line ${line}: duplicate id "${id}", first seen on line ${ids.get(id)}.`);
      } else {
        ids.set(id, line);
      }
      if (tag === 'g' && element.getAttribute('data-kind') === 'box') {
        for (const part of this.missingParts(element, id)) {
          issues.push(`Line ${line}: box #${id} lacks direct child ${part}.`);
        }
      }
    }
    return {
      width: root.getAttribute('width') ?? '',
      height: root.getAttribute('height') ?? '',
      total: elements.length,
      tags: Array.from(counts, ([tag, count]) => ({ tag, count })),
      issueCount: issues.length,
      issues: issues.slice(0, 20),
    };
  }

  private parse(source: string): Element {
    const parser = new DOMParser({ onError: onWarningStopParsing });
    let xml;
    try {
      xml = parser.parseFromString(source, 'image/svg+xml');
    } catch (error) {
      if (!(error instanceof ParseError)) throw error;
      const line = error.locator?.lineNumber;
      throw new SyntaxError(line ? `Invalid XML near line ${line}.` : 'Expected SVG XML source.');
    }
    const root = xml.documentElement;
    if (xml.doctype) throw new SyntaxError('DOCTYPE is unsupported by the CLI.');
    if (!root || root.localName !== 'svg' || (root.namespaceURI && root.namespaceURI !== this.namespace)) {
      throw new SyntaxError('Expected an SVG root element.');
    }
    return root;
  }

  private missingParts(group: Element, id: string): string[] {
    const parts = new Set([`rect#${id}-rect`, `text#${id}-label`]);
    for (const child of group.childNodes) {
      if (child.nodeType === 1) parts.delete(`${child.localName}#${(child as Element).getAttribute('id')}`);
    }
    return [...parts];
  }
}
