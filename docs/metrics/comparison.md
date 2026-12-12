# CLI 重构前后对比

来源为 Git 中的生产源码。范围、计算规则及复现命令见 [统计说明](README.md)。

基准源码指纹 `f70a55f8c1bcea64f6087d784c38acbc0818a4124e181f4dc19d2370eae2d302`

目标源码指纹 `d55a469e7156e6d46b4948135583a2bec538a71266e4885d0a75f39c21366391`

## CLI 汇总

| 范围 | 基准文件数 | 目标文件数 | 基准行数 | 目标行数 | 行数增量 | 基准圈复杂度 | 目标圈复杂度 | 圈复杂度增量 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| 内核 | 39 | 16 | 682 | 562 | -120 | 234 | 212 | -22 |
| 装配处 | 7 | 9 | 243 | 333 | 90 | 78 | 123 | 45 |
| 插件 | 0 | 49 | 0 | 595 | 595 | 0 | 156 | 156 |
| CLI 合计 | 46 | 74 | 925 | 1490 | 565 | 312 | 491 | 179 |

## VS Code 扩展（单列）

| 范围 | 基准文件数 | 目标文件数 | 基准行数 | 目标行数 | 行数增量 | 基准圈复杂度 | 目标圈复杂度 | 圈复杂度增量 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| VS Code 扩展 | 0 | 4 | 0 | 78 | 78 | 0 | 14 | 14 |

## 内核文件清单

| 文件 | 职责 | 基准行数 | 目标行数 | 基准圈复杂度 | 目标圈复杂度 | 圈复杂度增量 |
|---|---|---:|---:|---:|---:|---:|
| `src/application/DocumentStore.ts` | 定义文档存储接口 | 5 | 5 | 0 | 0 | 0 |
| `src/application/EditOperation.ts` | 定义可撤销操作契约 | 7 | 8 | 0 | 0 | 0 |
| `src/application/EditorSession.ts` | 管理当前文档、文件路径与历史 | 55 | 62 | 14 | 16 | 2 |
| `src/application/History.ts` | 管理撤销栈、重做栈与文档操作限制 | 33 | 34 | 8 | 8 | 0 |
| `src/application/TreeView.ts` | 生成文档树和子树的文本 | 17 | 21 | 8 | 12 | 4 |
| `src/commands/AddToCommand.ts` | 实现 addto 命令 | 10 | — | 2 | — | -2 |
| `src/commands/Argument.ts` | 保存单个参数及引号信息 | 3 | 3 | 1 | 1 | 0 |
| `src/commands/Arguments.ts` | 参数数量、数字和容器子句解析 | 20 | 20 | 12 | 12 | 0 |
| `src/commands/BackCommand.ts` | 实现 back 命令 | 10 | — | 2 | — | -2 |
| `src/commands/CanvasCommand.ts` | 实现 canvas 命令 | 9 | — | 5 | — | -5 |
| `src/commands/Command.ts` | 定义命令契约 | 2 | — | 0 | — | 0 |
| `src/commands/CreateCommand.ts` | 实现 create 命令 | 14 | — | 3 | — | -3 |
| `src/commands/DeleteCommand.ts` | 实现 delete 命令 | 12 | — | 2 | — | -2 |
| `src/commands/EditCommand.ts` | 在副本上编辑并提供撤销快照 | 27 | 27 | 7 | 7 | 0 |
| `src/commands/FrontCommand.ts` | 实现 front 命令 | 10 | — | 2 | — | -2 |
| `src/commands/GroupCommand.ts` | 实现 group 命令 | 11 | — | 2 | — | -2 |
| `src/commands/HelpCommand.ts` | 实现 help 命令 | 23 | — | 2 | — | -2 |
| `src/commands/InitCommand.ts` | 实现 init 命令 | 9 | — | 4 | — | -4 |
| `src/commands/MoveCommand.ts` | 实现 move 命令 | 13 | — | 2 | — | -2 |
| `src/commands/ReadCommand.ts` | 实现 read 命令 | 9 | — | 2 | — | -2 |
| `src/commands/RedoCommand.ts` | 实现 redo 命令 | 9 | — | 2 | — | -2 |
| `src/commands/SaveCommand.ts` | 实现 save 命令 | 9 | — | 3 | — | -3 |
| `src/commands/ScaleCommand.ts` | 实现 scale 命令 | 12 | — | 2 | — | -2 |
| `src/commands/SetCommand.ts` | 实现 set 命令 | 12 | — | 2 | — | -2 |
| `src/commands/ShowCommand.ts` | 实现 show 命令 | 9 | — | 2 | — | -2 |
| `src/commands/TreeCommand.ts` | 实现 tree 命令 | 11 | — | 3 | — | -3 |
| `src/commands/UndoCommand.ts` | 实现 undo 命令 | 9 | — | 2 | — | -2 |
| `src/commands/UngroupCommand.ts` | 实现 ungroup 命令 | 10 | — | 2 | — | -2 |
| `src/contracts/index.ts` | 定义四个扩展点与插件上下文，导出插件可用的领域抽象 | — | 64 | — | 0 | 0 |
| `src/domain/Circle.ts` | 圆的几何属性 | 5 | — | 2 | — | -2 |
| `src/domain/Ellipse.ts` | 椭圆的几何属性 | 5 | — | 2 | — | -2 |
| `src/domain/GeometryShape.ts` | 几何字段校验与变换 | 29 | 29 | 14 | 14 | 0 |
| `src/domain/Group.ts` | 管理子节点和递归变换 | 35 | 36 | 13 | 14 | 1 |
| `src/domain/Line.ts` | 线段端点 | 5 | — | 2 | — | -2 |
| `src/domain/Numbers.ts` | 校验数值和范围 | 21 | 21 | 9 | 9 | 0 |
| `src/domain/Rect.ts` | 矩形的几何属性 | 5 | — | 2 | — | -2 |
| `src/domain/Shape.ts` | 图形公共属性与行为 | 44 | 46 | 26 | 28 | 2 |
| `src/domain/ShapeFactory.ts` | 按类型创建图形并从属性恢复 | 46 | — | 17 | — | -17 |
| `src/domain/SvgDocument.ts` | 维护画布、全局 ID 和树结构 | 91 | 92 | 45 | 45 | 0 |
| `src/domain/Text.ts` | 文字内容与位置 | 16 | — | 6 | — | -6 |
| `src/registry/PluginRegistry.ts` | 暂存注册、核对清单并提供查找与属性分派 | — | 93 | — | 46 | 46 |
| `src/registry/RegistrationError.ts` | 区分重复注册、清单不符等注册错误与运行时异常 | — | 1 | — | 0 | 0 |

## 装配处文件清单

| 文件 | 职责 | 基准行数 | 目标行数 | 基准圈复杂度 | 目标圈复杂度 | 圈复杂度增量 |
|---|---|---:|---:|---:|---:|---:|
| `src/cli/CommandDispatcher.ts` | 按名称分发命令 | 52 | 12 | 2 | 2 | 0 |
| `src/cli/CommandRunner.ts` | 执行输入行并格式化错误 | 17 | 17 | 5 | 5 | 0 |
| `src/cli/Repl.ts` | 交互提示和逐行读取 | 15 | 15 | 7 | 7 | 0 |
| `src/cli/Tokenizer.ts` | 识别参数、引号和注释 | 30 | 30 | 16 | 16 | 0 |
| `src/host/Composition.ts` | 组装内置能力并根据启动参数选择新增插件的装配方式 | — | 23 | — | 12 | 12 |
| `src/host/PluginLoader.ts` | 解析配置和模块，读取清单并调用统一激活流程 | — | 104 | — | 34 | 34 |
| `src/infrastructure/FileDocumentStore.ts` | 从文件读取文档并保存 | 26 | 26 | 6 | 6 | 0 |
| `src/infrastructure/SvgCodec.ts` | SVG 与图形树之间的转换 | 97 | 96 | 42 | 41 | -1 |
| `src/main.ts` | 组装宿主并启动 CLI | 6 | 10 | 0 | 0 | 0 |

## 插件文件清单

| 文件 | 职责 | 基准行数 | 目标行数 | 基准圈复杂度 | 目标圈复杂度 | 圈复杂度增量 |
|---|---|---:|---:|---:|---:|---:|
| `plugins/builtin-commands/AddToCommand.ts` | 实现 addto 命令 | — | 8 | — | 2 | 2 |
| `plugins/builtin-commands/BackCommand.ts` | 实现 back 命令 | — | 8 | — | 2 | 2 |
| `plugins/builtin-commands/BuiltinCommand.ts` | 为每次调用创建独立的命令对象 | — | 12 | — | 2 | 2 |
| `plugins/builtin-commands/BuiltinCommands.ts` | 注册 Phase 1 的命令 | — | 45 | — | 1 | 1 |
| `plugins/builtin-commands/CanvasCommand.ts` | 实现 canvas 命令 | — | 7 | — | 5 | 5 |
| `plugins/builtin-commands/CreateCommand.ts` | 实现 create 命令 | — | 11 | — | 3 | 3 |
| `plugins/builtin-commands/DeleteCommand.ts` | 实现 delete 命令 | — | 10 | — | 2 | 2 |
| `plugins/builtin-commands/FrontCommand.ts` | 实现 front 命令 | — | 8 | — | 2 | 2 |
| `plugins/builtin-commands/GroupCommand.ts` | 实现 group 命令 | — | 9 | — | 2 | 2 |
| `plugins/builtin-commands/HelpCommand.ts` | 实现 help 命令 | — | 18 | — | 4 | 4 |
| `plugins/builtin-commands/InitCommand.ts` | 实现 init 命令 | — | 7 | — | 4 | 4 |
| `plugins/builtin-commands/MoveCommand.ts` | 实现 move 命令 | — | 11 | — | 3 | 3 |
| `plugins/builtin-commands/ReadCommand.ts` | 实现 read 命令 | — | 7 | — | 2 | 2 |
| `plugins/builtin-commands/RedoCommand.ts` | 实现 redo 命令 | — | 7 | — | 2 | 2 |
| `plugins/builtin-commands/SaveCommand.ts` | 实现 save 命令 | — | 7 | — | 3 | 3 |
| `plugins/builtin-commands/ScaleCommand.ts` | 实现 scale 命令 | — | 10 | — | 2 | 2 |
| `plugins/builtin-commands/SetCommand.ts` | 实现 set 命令 | — | 10 | — | 3 | 3 |
| `plugins/builtin-commands/ShowCommand.ts` | 实现 show 命令 | — | 7 | — | 2 | 2 |
| `plugins/builtin-commands/TreeCommand.ts` | 实现 tree 命令 | — | 8 | — | 3 | 3 |
| `plugins/builtin-commands/UndoCommand.ts` | 实现 undo 命令 | — | 7 | — | 2 | 2 |
| `plugins/builtin-commands/UngroupCommand.ts` | 实现 ungroup 命令 | — | 8 | — | 2 | 2 |
| `plugins/builtin-commands/index.ts` | 导出 builtin-commands 的插件入口 | — | 3 | — | 0 | 0 |
| `plugins/builtin-shapes/BuiltinShapes.ts` | 注册基础图形和分组容器 | — | 24 | — | 1 | 1 |
| `plugins/builtin-shapes/Circle.ts` | 圆的几何属性 | — | 5 | — | 2 | 2 |
| `plugins/builtin-shapes/Ellipse.ts` | 椭圆的几何属性 | — | 5 | — | 2 | 2 |
| `plugins/builtin-shapes/Line.ts` | 线段端点 | — | 5 | — | 2 | 2 |
| `plugins/builtin-shapes/Rect.ts` | 矩形的几何属性 | — | 5 | — | 2 | 2 |
| `plugins/builtin-shapes/SvgShapeProvider.ts` | 校验创建参数并从 XML 属性和子节点恢复基础图形 | — | 27 | — | 14 | 14 |
| `plugins/builtin-shapes/Text.ts` | 文字内容与位置 | — | 16 | — | 6 | 6 |
| `plugins/builtin-shapes/index.ts` | 导出 builtin-shapes 的插件入口 | — | 3 | — | 0 | 0 |
| `plugins/command-dir/DirCommand.ts` | 实现 dir 命令 | — | 31 | — | 10 | 10 |
| `plugins/command-dir/DirPlugin.ts` | 装配目录访问适配器并注册目录命令 | — | 9 | — | 1 | 1 |
| `plugins/command-dir/DirectoryReader.ts` | 抽象当前目录的直接子项读取 | — | 8 | — | 0 | 0 |
| `plugins/command-dir/NodeDirectoryAdapter.ts` | 把 Node 文件系统条目转换为目录接口的数据 | — | 11 | — | 4 | 4 |
| `plugins/command-dir/index.ts` | 导出 command-dir 的插件入口 | — | 6 | — | 0 | 0 |
| `plugins/command-stats/StatsCommand.ts` | 实现 stats 命令 | — | 24 | — | 5 | 5 |
| `plugins/command-stats/StatsPlugin.ts` | 注册图形统计命令 | — | 8 | — | 1 | 1 |
| `plugins/command-stats/index.ts` | 导出 command-stats 的插件入口 | — | 4 | — | 0 | 0 |
| `plugins/shape-box/Box.ts` | 维护矩形、标题和嵌套图形组成的复合容器 | — | 43 | — | 15 | 15 |
| `plugins/shape-box/BoxAttributes.ts` | 把复合图形的填充、标题修改路由到必要子部件 | — | 22 | — | 8 | 8 |
| `plugins/shape-box/BoxPlugin.ts` | 注册复合图形和属性处理器 | — | 10 | — | 1 | 1 |
| `plugins/shape-box/BoxProvider.ts` | 创建及读回复合图形 | — | 26 | — | 4 | 4 |
| `plugins/shape-box/index.ts` | 导出 shape-box 的插件入口 | — | 5 | — | 0 | 0 |
| `plugins/tree-box-label/BoxTypeLabel.ts` | 为复合图形追加类型标签 | — | 9 | — | 2 | 2 |
| `plugins/tree-box-label/TreeBoxLabelPlugin.ts` | 注册复合图形标签 | — | 8 | — | 1 | 1 |
| `plugins/tree-box-label/index.ts` | 导出 tree-box-label 的插件入口 | — | 4 | — | 0 | 0 |
| `plugins/tree-star/ModifiedStar.ts` | 比较保存状态，为未保存变化添加星号 | — | 37 | — | 21 | 21 |
| `plugins/tree-star/TreeStarPlugin.ts` | 注册未保存变化标签 | — | 8 | — | 1 | 1 |
| `plugins/tree-star/index.ts` | 导出 tree-star 的插件入口 | — | 4 | — | 0 | 0 |

## VS Code 扩展文件清单

| 文件 | 职责 | 基准行数 | 目标行数 | 基准圈复杂度 | 目标圈复杂度 | 圈复杂度增量 |
|---|---|---:|---:|---:|---:|---:|
| `vscode-extension/src/SvgFileDecoration.ts` | 给 Explorer 中的 SVG 文件添加标记并排除目录 | — | 14 | — | 4 | 4 |
| `vscode-extension/src/SvgOutline.ts` | 构建 SVG 元素大纲和源代码位置 | — | 35 | — | 6 | 6 |
| `vscode-extension/src/SvgSymbolProvider.ts` | 把源码位置与层级转换成原生大纲文档符号 | — | 19 | — | 3 | 3 |
| `vscode-extension/src/extension.ts` | 激活 VS Code 扩展并注册功能 | — | 10 | — | 1 | 1 |
