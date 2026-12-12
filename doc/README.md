# Lab1 Phase 2 · 插件实践与 SVG 编辑器重构

**项目仓库与提交分支**　[https://github.com/fggf233/AdvancedSE/tree/lab2](https://github.com/fggf233/AdvancedSE/tree/lab2)

**验收版本**　[`p2`](https://github.com/fggf233/AdvancedSE/tree/p2)　**对照版本**　[`final`](https://github.com/fggf233/AdvancedSE/tree/final)　[作业原文](../phase_cli_2-研-1.md)

本次实验把同一个 SVG 流程图用于三个场景。VS Code 扩展负责从文件定位到源码，CLI 负责编辑与保存，DSH 工具帮助智能体在发出编辑命令前检查图形结构。

## 1. VS Code 扩展

在 [vscode-extension](../vscode-extension) 目录执行 `npm ci`、`npm test`，用 VS Code 打开该目录，按 F5 启动 **Run SVG Outline**。在新窗口中展开 Outline，使用文本编辑器打开 [example.svg](../vscode-extension/sample/example.svg)。

| 资源管理器 | 原生 Outline 定位 |
|---|---|
| ![只有 SVG 文件带标记](images/vscode-svg-badge.png) | ![选中 rect#start 定位到源代码](images/vscode-svg-outline.png) |

在独立的扩展宿主中，未加载时显示 [No symbols found](images/vscode-before.png)。加载后 `example.svg` 出现 `[]`，同后缀目录和文本文件保持原样。点击 `rect#start` 后光标落在第 3 行第 6 列。没有 id 的文本节点显示为 `text`。编辑未保存缓冲区可见 [名称变化](images/vscode-edited.png)，输入 [不完整 XML](images/vscode-incomplete.png) 时大纲清空，撤销后恢复。

[activate](../vscode-extension/src/extension.ts) 注册两个提供者。宿主管理视图、刷新、点击跳转和释放注册。文件装饰提供者用 URI 查询文件类型，返回 FileDecoration，由宿主把标记合成到文件行。它和经典 Decorator 都能追加展示信息，区别在于经典装饰器持有同接口组件并转发操作，此处插件只实现回调接口。Adapter 的作用在符号提供者中更直观，它把解析器的层级与字符偏移转换为 VS Code 接受的 DocumentSymbol 和范围。

Phase 1 的模型会补全缺失的 id、限制标签和属性，且不保留源码位置。大纲应忠实显示未保存的源码，因此只沿用深度优先遍历的思路，改用 saxes 的开闭标签事件和栈记录范围。详见[操作步骤、模式对照和复用分析](vscode.md)。

## 2. CLI 运行与验收

安装 Node.js 22 或更新版本，从仓库根目录运行。Windows PowerShell 可将 `npm` 写作 `npm.cmd`，避免脚本执行策略影响。

```sh
npm ci
npm test
node scripts/verify-transcripts.mjs
node scripts/verify-assembly.mjs
node scripts/metrics.mjs final p2 --check
```

`npm test` 会先编译。提交差异和度量脚本需要包含历史及标签的 Git 仓库。首次报告可用 `node scripts/metrics.mjs final ef9a05e --framework --check` 核验。

| 启动命令 | 装配方式 |
|---|---|
| `node dist/src/main.js` | A，组合根依次装入内置包和五个可选包 |
| `node dist/src/main.js --config plugins.config.json` | B，内置包加配置中的可选包 |
| `node dist/src/main.js --base` | A，仅内置命令和图形 |
| `node dist/src/main.js --config doc/transcript/base.config.json` | B，空插件列表，仅保留内置能力 |

Windows 还可使用 `.\scripts\run.cmd cli` 或 `.\scripts\run.cmd cli --config plugins.config.json`。这两个入口在项目目录编译，在调用者目录启动 CLI。交互时输入 `help` 查看命令，Ctrl+C 退出。

### 一次完整操作

```text
dir
init
create box n1 120 100 160 60 "开始"
stats
save example-box.svg
set n1 fill #f5a623
tree
undo
tree
```

统计结果为 `rect: 1  text: 1  (total 2, containers 1)`。第一次 `tree` 的根、容器和矩形带星号，标题没有变化。撤销后星号消失，容器保留 `(box)`。

### 扩展点清单

四个接口及公开领域类型集中在 [src/contracts/index.ts](../src/contracts/index.ts)。包入口默认导出插件实例，`activate(ctx, options)` 调用注册接口。下面的错误均由 CLI 加上 `error:` 前缀。

| 接口与职责 | 调用位置 | 实现 | 禁用可选插件时 | 失败行为 |
|---|---|---|---|---|
| `ShapeProvider` 创建及恢复图形 | [PluginRegistry.create / restore](../src/registry/PluginRegistry.ts)，分别由 [CreateCommand.apply](../plugins/builtin-commands/CreateCommand.ts) 和 [SvgCodec.decode](../src/infrastructure/SvgCodec.ts) 使用 | [SvgShapeProvider](../plugins/builtin-shapes/SvgShapeProvider.ts) 注册六种基础类型，[BoxProvider](../plugins/shape-box/BoxProvider.ts) 组装复合图形 | 支持 rect、circle、ellipse、line、text 和 g。读到未知 data-kind 时按原标签还原 | 未注册类型报 `unknown shape type`，还原后标签不符报 `invalid SVG element`。创建、读回抛错均不替换当前文档 |
| `Command` 声明命令名、帮助并执行 | [CommandDispatcher.dispatch](../src/cli/CommandDispatcher.ts) 查表后调用 execute，[HelpCommand.execute](../plugins/builtin-commands/HelpCommand.ts) 汇总帮助 | [BuiltinCommand](../plugins/builtin-commands/BuiltinCommand.ts) 为每次调用新建动作，[StatsCommand](../plugins/command-stats/StatsCommand.ts)、[DirCommand](../plugins/command-dir/DirCommand.ts) 独立提供参数和帮助 | 保留原 19 条命令及帮助排版，隐藏未加载命令 | 未注册报 `unknown command: <name>`。参数或执行异常交给 [CommandRunner.run](../src/cli/CommandRunner.ts) 格式化，继续下一条输入 |
| `TreeDecorator` 给每行追加标签 | [TreeView.render](../src/application/TreeView.ts) 对根和每个节点调用 suffix | [BoxTypeLabel](../plugins/tree-box-label/BoxTypeLabel.ts)、[ModifiedStar](../plugins/tree-star/ModifiedStar.ts) | 无注册或空标签时不增加空格，保留原树 | 缺少 suffix 在激活时被拒绝。执行时抛错会中止当前树的生成，输出错误，不打印半棵树 |
| `AttributeHandler` 处理特定属性含义 | [SetCommand.apply](../plugins/builtin-commands/SetCommand.ts) 调用 [PluginRegistry.set](../src/registry/PluginRegistry.ts)，先 handles 再 apply | [BoxAttributes](../plugins/shape-box/BoxAttributes.ts) 处理 fill、label | 无命中时调用原图形 set，普通矩形可设 fill，label 报 `unknown attribute: label` | 多个命中报 `ambiguous attribute: <attr>`，执行异常丢弃工作副本，保留两条历史栈 |

### 两种装配与失败处理

[Composition.assemble](../src/host/Composition.ts) 总是先装入两个内置包。A 提供类型可检查的导入函数。B 读取 [plugins.config.json](../plugins.config.json)，相对路径基于配置文件所在目录，包名通过该位置的 Node 模块解析规则查找。可用下列配置单独试用命令。

```json
{
  "plugins": [
    { "module": "./plugins/command-stats", "options": {} },
    { "module": "./plugins/command-dir", "enabled": false }
  ]
}
```

`module` 为非空字符串，`enabled` 缺省为 true，false 时跳过解析和求值。对象 `options` 原样传给 activate 的第二个参数，缺省传空对象。当前五个可选包不要求选项。仓库内各包的 main 指向根项目编译产生的 `dist/plugins/<包名>/index.js`。

A、B 都经过 [PluginLoader.install](../src/host/PluginLoader.ts) 与 [PluginRegistry.activate](../src/registry/PluginRegistry.ts)。名称重复、清单错误和模块异常只影响该插件，后续包继续加载。配置结构不合法时整个列表作废。

| 情况 | 终端输出 |
|---|---|
| 配置解析或结构检查失败 | `error: invalid plugin config` |
| 顶层入口解析不到 | `error: plugin not found: <module>` |
| 模块没有默认导出 | `error: plugin has no default export: <module>` |
| 声明与暂存项不符 | `error: plugin manifest mismatch: <name> (declared: …, registered: …)` |
| 模块求值、依赖或激活失败 | `error: plugin failed to activate: <name> (<reason>)` |
| 同类重名 | `error: duplicate registration: <category>/<name>` |

### 命令插件和目录适配器

`stats` 从画布子节点按当前顺序深度优先遍历，用 Map 保留叶子类型首次出现顺序。可容纳子节点的图形一律计作容器，空组也计入，根 SVG 除外。两条查询命令都不调用 `session.edit` 或历史屏障。

| Adapter 角色 | 代码与职责 |
|---|---|
| Client | [DirCommand.execute](../plugins/command-dir/DirCommand.ts) 取得 process.cwd()，分组、排序并生成文本 |
| Target | [DirectoryReader.list](../plugins/command-dir/DirectoryReader.ts) 只返回直接子项的名称和类别，测试可替换 |
| Adapter | [NodeDirectoryAdapter.list](../plugins/command-dir/NodeDirectoryAdapter.ts) 将 Dirent 转成 directory、file、other |
| Adaptee | Node 文件系统的 readdirSync 与 Dirent。适配器不递归，也不跟随符号链接 |

目录、普通文件、其他项依次输出，每组按名称的 UTF-16 码元升序排列。标记后有两个空格，隐藏项保留，排除 `.` 和 `..`。符号链接等特殊项显示为 `[OTHER]`。空目录显示 `(empty directory)`，读取失败显示 `error: cannot read directory: <path>`。read 和 save 不改变当前工作目录。见[替身及真实临时目录测试](../test/directory.test.ts)。

## 3. 设计决策与代价

### ADR 1　属性语义与撤销边界

把目标 id 交给处理器会迫使它再查一次文档。改为由命令先定位工作副本中的 Shape，处理器通过公开类型、方法和子节点判断是否负责。`handles` 必须无副作用。按注册顺序检查所有处理器，拒绝多重命中，避免执行顺序决定颜色或文字。

[EditCommand.perform](../src/commands/EditCommand.ts) 在副本上执行一次 apply，成功后保存前后快照。[History.execute](../src/application/History.ts) 随后把命令压入撤销栈并清空重做栈。一次 set 改几个子部件都只产生一个记录。处理器抛错时副本被丢弃，原属性逻辑也不会执行。[测试](../test/extensions.test.ts) 同时覆盖修改两个子件、部分写入后抛错、冲突与白名单回退。代价是每次编辑需要复制文档。

### ADR 2　复合图形的身份、保护和读回

[Box](../plugins/shape-box/Box.ts) 继承 Group，沿用分组的移动、缩放和嵌套能力。创建标题时，横坐标采用 `x + min(20, w/2)`，纵坐标采用 `y + h/2 + 5`，默认底色为 `#4a90d9`。这是流程图样例的固定偏移，未测量字体宽度。两个必须存在的直属部件使用 `<id>-rect` 和 `<id>-label`。SvgDocument.add 在挂接前检查整棵子树，任何 id 冲突都会拒绝创建。

序列化保留标准 `g` 标签并附加 `data-kind="box"`。已安装时依据直属子节点的类型和 id 恢复，允许调换源文件中的顺序和追加嵌套内容。部件缺失或类型错误时拒绝整个 read，避免留下无法编辑的对象。未安装时按普通 g 恢复，保留子树，再保存会丢失复合语义标记。导入前预扫全部显式 id，包括根元素。重复 id 在两种模式中都被拒绝。

禁止直接删除、改挂、重组或前后重排必要部件，也拒绝拆开整个 box。允许移动、删除整个 box，并允许操作附加子节点。独立测试用[图形工厂替身](../test/box.test.ts)，会话测试覆盖[嵌套、回退、历史与失败读入](../test/box-session.test.ts)。

### ADR 3　星号与同一行标签顺序

`init`、成功的 `read` 和 `save` 产生新的基线快照。空白画布初始无星号，新建节点立即带星。ModifiedStar 在实例字段缓存基线索引，对比 id、类型、父节点、文本、属性值、子树和子节点顺序。修改叶子时标记它及所有祖先，删除时标记剩余的受影响祖先。换组会标记该节点和新旧祖先，组内调序只影响容器及祖先。画布尺寸变化只标根。

撤销回保存内容会消星，重做会重新出现。保存失败不移动基线。标签按注册顺序以一个空格连接，默认 `g#n1 (box) *`。反转装配顺序可得到 `g#n1 * (box)`。两个插件互不引用，代价是深层嵌套的树可能反复比较下层节点。见[独立状态测试](../test/decorators.test.ts)和[会话测试](../test/tree-session.test.ts)。

### ADR 4　激活结束后校验清单

仅在导入前查看 package.json 无法确认插件实际注册了什么。加载器先检查整份配置，再按顺序加载。每个包使用临时上下文，等待 activate 完成后比较 `shapes`、`commands`、`decorators`、`attributes` 四类名称的集合。未声明类别视为空，数组顺序不参与比较，注册顺序保留。缺少必要方法、同类重名、类别或名称不匹配及激活异常都不会提交该包的注册。

失败回滚限于注册表和编辑工作副本。进程内插件应来自可信代码，框架无法撤回插件自行写入的外部文件。[加载器测试](../test/loader.test.ts) 使用临时 ESM 包验证相对路径、带作用域包名、参数、禁用、清单隐藏、依赖失败和回滚。

## 4. 架构与提交证据

### 依赖变化

[Phase 1 的 PlantUML](architecture.puml) 中，分发器直接选择命令构造器，ShapeFactory 直接选择图形类。

![Phase 1 模块依赖](architecture.svg)

[Phase 2 的 PlantUML](architecture-p2.puml) 中，组合根决定加载哪些包，插件只引用公开契约。CommandDispatcher 按名查找命令。创建与 SVG 读入共享同一组图形提供者，树渲染逐行请求标签。内核保留对象组合、文档不变量和历史。

![Phase 2 模块依赖](architecture-p2.svg)

[首次度量](../docs/metrics/framework.md)对应 `ef9a05e`。[最终度量](../docs/metrics/comparison.md)逐文件列出职责、物理行数与圈复杂度，[计算方法](../docs/metrics/README.md)说明统计范围。内核行数和圈复杂度下降，整体规模上升。原命令与图形类迁入插件，新增装配、校验和失败处理也增加了分支。判断扩展是否局部化还要看接入提交中的实际差异。VS Code 单列，DSH 独立于 CLI 统计。

### 过程记录

1. `60e62f2` 准备样例，`a35a7d7` 完成文件标记，`8e190a0` 完成大纲、操作截图与复用分析。
2. `c857d41` 固定基础输出。`ef9a05e` 迁移内置能力，`d0c57b4` 提交首次度量。主项目锁定 TypeScript 5.9.3，使度量脚本和架构测试可使用编译器 API。
3. 从 `d0c57b4` 分出 A、B 两条开发线，每一步都分别编译并比较行为。合并提交 `3d70756` 保存两条历史，`accd495` 保存扩展会话的输出。
4. `770873a` 加入 DSH 工具，`01bd7f5`、`825eaf1`、`e3a53d0` 依次修复边界问题。`6c7374f` 纳入测试、差异和度量检查。

| 新增插件 | A 代码装配 | B 配置装配 | 随包新增的测试 |
|---|---|---|---|
| command-stats、command-dir | [5f1a181](https://github.com/fggf233/AdvancedSE/commit/5f1a181) | [dc2468a](https://github.com/fggf233/AdvancedSE/commit/dc2468a) | stats、directory、commands 和图形替身 SampleLeaf |
| shape-box | [4ad6b72](https://github.com/fggf233/AdvancedSE/commit/4ad6b72) | [6670da9](https://github.com/fggf233/AdvancedSE/commit/6670da9) | box 独立测试与 box-session 集成测试 |
| tree-box-label、tree-star | [06ed03f](https://github.com/fggf233/AdvancedSE/commit/06ed03f) | [6c234a0](https://github.com/fggf233/AdvancedSE/commit/6c234a0) | decorators 独立测试与 tree-session 集成测试 |

每个新包的 package.json 仅声明模块入口、类型、名称和 contributes。以上六个提交均未改根依赖或锁文件。排除新插件和测试后，A 只改 `src/host/Composition.ts`，B 只改 `plugins.config.json`。可用[检查脚本](../scripts/verify-assembly.mjs)一次核对六次提交。手动复核 box 时可在 PowerShell 执行以下命令。

```powershell
git diff --name-status '4ad6b72^' 4ad6b72
git diff --name-status '6670da9^' 6670da9
git ls-tree --name-only '4ad6b72^' -- src plugins
git diff '4ad6b72^' 4ad6b72 -- src plugins ':(exclude)src/host/Composition.ts' ':(exclude)plugins/shape-box'
git diff '6670da9^' 6670da9 -- src plugins ':(exclude)plugins/shape-box'
rg -n 'import|require|switch' src/host/PluginLoader.ts
```

最后两个 diff 应为空。加载器通过模块解析出的 URL 做动态导入，具体包名位于组合根和配置中。

### 验收与 AI 协作复核

从独立检出目录执行 `npm ci` 后，CLI 的 56 项测试、VS Code 的 2 项解析测试和 DSH 的 6 项测试通过。四组会话分别在相同工作目录、初始文件和插件顺序下运行，按字节比较标准输出和生成的 SVG。输入、预期输出、外部文件及复核步骤见[会话目录](transcript/README.md)。

| 会话 | 输出字节数 | 结果 |
|---|---:|---|
| [§6 基础输入](transcript/cli-1.txt) | 1164 | A、B、重新编译的 final 一致 |
| [其余原命令](transcript/cli-regression.txt) | 2285 | A、B、重新编译的 final 一致 |
| [§6.1 版本 B](transcript/cli-2.txt) | 890 | A、B 一致，两个 box 和连线分组后保存 8 个元素 |
| [统计与目录](transcript/cli-3.txt) | 873 | A、B 一致，日志留在内存，目录内容固定 |

基础会话比较使用禁用可选插件的实际程序输出。扩展会话保留原 CLI 的 `undone:` 摘要和完整属性名，开启星号后会显示新增节点的标记。示例与实际结果可对照 [box 会话输出](transcript/cli-2.expected.txt)。

1. 复核 AI 生成的导入逻辑时，用根和子节点共用 id 的 SVG 测出漏检。把预扫起点改为根，同时补充 DSH 的同类测试。
2. 用会捕获重名异常的插件检验回滚。初版允许插件自行吞掉异常，现记录首次冲突，即使激活函数正常返回也拒绝整个包。
3. 模拟 exports 隐藏清单且 dist 目录只有模块类型声明的包。加载器改为查找包根清单，避免误读嵌套文件。加载时缺少内部依赖和缺少顶层包分别报错。

## 5. DSH 插件

[inspect_svg](../dsh-plugin/README.md) 接收 SVG 源码，报告画布尺寸、元素数量、缺失或重复的 id、不支持的元素和 box 部件错误。以[上一阶段的复杂流程图](../examples/complex.svg)验证，识别出 130 个元素，其中有 17 个分组，未发现以上结构问题。

```sh
npm ci --prefix dsh-plugin
npm test --prefix dsh-plugin
```

验证使用真实 Cordis 上下文与 DSH ToolsService，覆盖工具注册、调用、参数和结果校验、取消及卸载。未连接模型会话或发布到插件市场。具体接入步骤、错误示例、参考实现及检查范围见[插件说明](../dsh-plugin/README.md)。
