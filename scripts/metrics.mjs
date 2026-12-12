import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import ts from 'typescript';

const root = new URL('../', import.meta.url);
const cliAreas = ['内核', '装配处', '插件'];
const extension = 'VS Code 扩展';
const roles = {
  main: '组装宿主并启动 CLI', Repl: '交互提示和逐行读取', Tokenizer: '识别参数、引号和注释',
  CommandDispatcher: '按名称分发命令', CommandRunner: '执行输入行并格式化错误',
  Command: '定义命令契约', Argument: '保存单个参数及引号信息', Arguments: '参数数量、数字和容器子句解析',
  EditCommand: '在副本上编辑并提供撤销快照', EditOperation: '定义可撤销操作契约',
  DocumentStore: '定义文档存储接口', EditorSession: '管理当前文档、文件路径与历史',
  History: '管理撤销栈、重做栈与文档操作限制', TreeView: '生成文档树和子树的文本',
  FileDocumentStore: '从文件读取文档并保存', SvgCodec: 'SVG 与图形树之间的转换',
  SvgDocument: '维护画布、全局 ID 和树结构', ShapeFactory: '按类型创建图形并从属性恢复',
  Shape: '图形公共属性与行为', GeometryShape: '几何字段校验与变换', Numbers: '校验数值和范围',
  Group: '管理子节点和递归变换', Circle: '圆的几何属性', Ellipse: '椭圆的几何属性',
  Rect: '矩形的几何属性', Text: '文字内容与位置', Line: '线段端点',
  Composition: '组装内置能力并根据启动参数选择新增插件的装配方式',
  RegistrationError: '区分重复注册、清单不符等注册错误与运行时异常',
  PluginRegistry: '暂存注册、核对清单并提供查找与属性分派',
  PluginLoader: '解析配置和模块，读取清单并调用统一激活流程',
  BuiltinCommand: '为每次调用创建独立的命令对象',
  BuiltinCommands: '注册 Phase 1 的命令',
  BuiltinShapes: '注册基础图形和分组容器',
  SvgShapeProvider: '校验创建参数并从 XML 属性和子节点恢复基础图形',
  extension: '激活 VS Code 扩展并注册功能',
  SvgFileDecoration: '给 Explorer 中的 SVG 文件添加标记并排除目录',
  SvgOutline: '构建 SVG 元素大纲和源代码位置',
  SvgSymbolProvider: '把源码位置与层级转换成原生大纲文档符号',
  Box: '维护矩形、标题和嵌套图形组成的复合容器',
  BoxPlugin: '注册复合图形和属性处理器', BoxProvider: '创建及读回复合图形',
  BoxAttributes: '把复合图形的填充、标题修改路由到必要子部件',
  TreeStarPlugin: '注册未保存变化标签', ModifiedStar: '比较保存状态，为未保存变化添加星号',
  TreeBoxLabelPlugin: '注册复合图形标签', BoxTypeLabel: '为复合图形追加类型标签',
  DirectoryReader: '抽象当前目录的直接子项读取',
  NodeDirectoryAdapter: '把 Node 文件系统条目转换为目录接口的数据',
  StatsPlugin: '注册图形统计命令', DirPlugin: '装配目录访问适配器并注册目录命令',
};

function area(path) {
  if (!path.endsWith('.ts') || /\.(d|test|spec)\.ts$/.test(path)) return;
  if (/\/(node_modules|test|tests|__tests__|fixtures|dist|out|build|coverage)\//.test(path)) return;
  if (path.startsWith('vscode-extension/src/')) return extension;
  if (path.startsWith('plugins/')) return '插件';
  if (/^src\/(main\.ts$|(?:cli|host|infrastructure)\/)/.test(path)) return '装配处';
  if (path.startsWith('src/')) return '内核';
}

function responsibility(path) {
  const name = basename(path, '.ts');
  if (path === 'src/contracts/index.ts') return '定义四个扩展点与插件上下文，导出插件可用的领域抽象';
  if (name.endsWith('Command') && !roles[name]) return `实现 ${name.slice(0, -7).toLowerCase()} 命令`;
  if (name === 'index') {
    if (path.startsWith('plugins/')) return `导出 ${path.split('/')[1]} 的插件入口`;
    return `导出 ${path.split('/').at(-2)} 的公开接口`;
  }
  if (roles[name]) return roles[name];
  if (path.startsWith('plugins/') && name.endsWith('Plugin')) return `注册 ${path.split('/')[1]} 提供的扩展`;
  throw new Error(`请为 ${path} 补充职责说明`);
}

const branches = new Set([
  ts.SyntaxKind.IfStatement, ts.SyntaxKind.ForStatement, ts.SyntaxKind.ForInStatement,
  ts.SyntaxKind.ForOfStatement, ts.SyntaxKind.WhileStatement, ts.SyntaxKind.DoStatement,
  ts.SyntaxKind.CaseClause, ts.SyntaxKind.CatchClause, ts.SyntaxKind.ConditionalExpression,
]);
const logical = new Set([
  ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken,
  ts.SyntaxKind.AmpersandAmpersandEqualsToken, ts.SyntaxKind.BarBarEqualsToken, ts.SyntaxKind.QuestionQuestionEqualsToken,
]);

function complexity(path, source) {
  const file = ts.createSourceFile(path, source, ts.ScriptTarget.Latest);
  if (file.parseDiagnostics.length) throw new Error(`${path}: ${file.parseDiagnostics[0].messageText}`);
  let count = 0;
  function visit(node) {
    if (ts.isFunctionLike(node) && node.body) count++;
    if (branches.has(node.kind) || (ts.isBinaryExpression(node) && logical.has(node.operatorToken.kind))) count++;
    ts.forEachChild(node, visit);
  }
  visit(file);
  return count;
}

function git(args, input) {
  return execFileSync('git', args, { cwd: root, input, maxBuffer: 32 * 1024 * 1024 });
}

function snapshot(ref) {
  const commit = git(['rev-parse', '--verify', '--end-of-options', `${ref}^{commit}`]).toString().trim();
  const paths = git(['ls-tree', '-rz', commit, '--', 'src', 'plugins', 'vscode-extension/src'])
    .toString().split('\0').filter(Boolean);
  const entries = paths.map(entry => {
    const [header, path] = entry.split('\t');
    return { path, oid: header.split(' ')[2], category: area(path) };
  }).filter(entry => entry.category);
  if (!entries.some(entry => entry.category === '内核')) throw new Error(`找不到 ${ref} 的 CLI 内核源码`);

  // Git reports blob lengths in bytes. Slice the buffer before decoding Unicode text.
  const blobs = git(['cat-file', '--batch'], entries.map(entry => entry.oid + '\n').join(''));
  const files = new Map();
  const digest = createHash('sha256');
  let offset = 0;
  for (const { path, oid, category } of entries) {
    const end = blobs.indexOf(10, offset);
    const [id, type, size] = blobs.toString('ascii', offset, end).split(' ');
    if (oid !== id || type !== 'blob') throw new Error(`无法读取 ${path}`);
    const source = blobs.toString('utf8', end + 1, end + 1 + Number(size));
    offset = end + 2 + Number(size);
    digest.update(path + '\0' + oid + '\n');
    const lines = source.split('\n').length - Number(source.endsWith('\n') || !source);
    files.set(path, { category, lines, cc: complexity(path, source) });
  }
  console.error(`${ref} → ${commit}`);
  return { files, fingerprint: digest.digest('hex') };
}

function report(before, after, framework) {
  const summary = [
    '| 范围 | 基准文件数 | 目标文件数 | 基准行数 | 目标行数 | 行数增量 | 基准圈复杂度 | 目标圈复杂度 | 圈复杂度增量 |',
    '|---|---:|---:|---:|---:|---:|---:|---:|---:|',
  ];
  const rows = [
    framework ? '# 框架可扩展节点的首次度量' : '# CLI 重构前后对比',
    '', '来源为 Git 中的生产源码。范围、计算规则及复现命令见 [统计说明](README.md)。',
    '', `基准源码指纹 \`${before.fingerprint}\``, '', `目标源码指纹 \`${after.fingerprint}\``,
    '', '## CLI 汇总', '', ...summary,
  ];
  const paths = [...new Set([...before.files.keys(), ...after.files.keys()])].sort();
  const inventory = '| 文件 | 职责 | 基准行数 | 目标行数 | 基准圈复杂度 | 目标圈复杂度 | 圈复杂度增量 |';
  for (const label of [...cliAreas, 'CLI 合计', extension]) {
    const totals = ({ files }) => {
      const group = [...files.values()].filter(f => label === 'CLI 合计' ? cliAreas.includes(f.category) : f.category === label);
      const sum = key => group.reduce((n, file) => n + file[key], 0);
      return { n: group.length, lines: sum('lines'), cc: sum('cc') };
    };
    const a = totals(before), b = totals(after);
    if (label === extension) rows.push('', '## VS Code 扩展（单列）', '', ...summary);
    rows.push(`| ${label} | ${a.n} | ${b.n} | ${a.lines} | ${b.lines} | ${b.lines - a.lines} | ${a.cc} | ${b.cc} | ${b.cc - a.cc} |`);
  }
  for (const label of [...cliAreas, extension]) {
    rows.push('', `## ${label}文件清单`, '', inventory, '|---|---|---:|---:|---:|---:|---:|');
    for (const path of paths.filter(p => area(p) === label)) {
      const a = before.files.get(path), b = after.files.get(path);
      rows.push(`| \`${path}\` | ${responsibility(path)} | ${a?.lines ?? '—'} | ${b?.lines ?? '—'} | ${a?.cc ?? '—'} | ${b?.cc ?? '—'} | ${(b?.cc ?? 0) - (a?.cc ?? 0)} |`);
    }
  }
  return rows.join('\n') + '\n';
}

const args = process.argv.slice(2);
const refs = args.filter(arg => !arg.startsWith('--'));
const modes = ['--check', '--stdout', '--framework'];
if (refs.length > 2 || args.some(arg => arg.startsWith('--') && !modes.includes(arg)) ||
    (args.includes('--check') && args.includes('--stdout'))) {
  throw new Error('用法：node scripts/metrics.mjs [基准版本] [目标版本] [--framework] [--stdout | --check]');
}
const framework = args.includes('--framework');
const [base = 'final', target = framework ? 'HEAD' : 'p2'] = refs;
const result = report(snapshot(base), snapshot(target), framework);
const path = `docs/metrics/${framework ? 'framework' : 'comparison'}.md`;
const destination = new URL(path, root);
if (args.includes('--check')) {
  if (readFileSync(destination, 'utf8').replaceAll('\r\n', '\n') !== result) throw new Error(`${path} 与 Git 源码不符`);
  console.log(`已核对 ${path}`);
} else if (args.includes('--stdout')) {
  process.stdout.write(result);
} else {
  writeFileSync(destination, result);
  console.log(`已生成 ${path}`);
}
