import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { basename, dirname, posix } from 'node:path';
import ts from 'typescript';

test('one class per file, core independent of plugins, plugins import only the public API', () => {
  for (const root of ['src', 'plugins']) {
    for (const file of readdirSync(root, { recursive: true, encoding: 'utf8' }).filter(file => file.endsWith('.ts'))) {
      const path = root + '/' + file.replaceAll('\\', '/');
      const source = ts.createSourceFile(path, readFileSync(path, 'utf8'), ts.ScriptTarget.Latest);
      const classes = source.statements.filter(ts.isClassDeclaration);
      assert.ok(classes.length <= 1, path);
      for (const item of classes) assert.equal(item.name?.text, basename(file, '.ts'), path);
      assert.equal(source.statements.some(ts.isFunctionDeclaration), false, path);
      const inspect = (node: ts.Node): void => {
        const specifier = ts.isImportDeclaration(node) || ts.isExportDeclaration(node) ? node.moduleSpecifier
          : ts.isCallExpression(node) && node.expression.kind === ts.SyntaxKind.ImportKeyword ? node.arguments[0] : undefined;
        if (specifier && ts.isStringLiteral(specifier) && specifier.text.startsWith('.')) {
          const target = posix.join(dirname(path), specifier.text);
          const info = path + ' -> ' + target;
          if (root === 'plugins') {
            assert.ok(target.startsWith(dirname(path) + '/') || target === 'src/contracts/index.js', info);
          } else if (path !== 'src/host/Composition.ts' && path !== 'src/main.ts') {
            assert.ok(target.startsWith('src/') && !target.startsWith('src/host/'), info);
            if (path.startsWith('src/domain/')) assert.ok(target.startsWith('src/domain/'), info);
          }
        }
        ts.forEachChild(node, inspect);
      };
      inspect(source);
    }
  }
});
