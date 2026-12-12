# DSH 插件 · SVG 结构检查

编辑流程图时，模型可能把复制出来的两组图形命名为同一个 `id`，也可能把 `box` 的标题放错层级。`inspect_svg` 让模型在给出 `move`、`set` 等命令前先检查 SVG 源码，按行号定位这些问题。

## 示例

在已启用插件的 DSH 会话中输入以下请求。

```text
请调用 inspect_svg 检查这段 SVG，告诉我 set n1 label "完成" 之前要修正什么。
<svg width="320" height="180">
  <g id="n1" data-kind="box">
    <rect id="n1-rect" x="10" y="20" width="90" height="30"/>
  </g>
  <text id="n1-label" x="20" y="40">开始</text>
</svg>
```

工具会统计到 3 个元素，并返回 `Line 2: box #n1 lacks direct child text#n1-label.`。标题存在，但它位于 `g` 外，需要把它移入 `n1`。修正后再检查，`issueCount` 应变为 0。

## 本地验证

在仓库根目录使用 Node.js 22 和 npm 运行。首次安装需要下载依赖，测试本身无需模型、API 密钥或 DSH 命令行程序。

```powershell
Set-Location dsh-plugin
npm.cmd ci
npm.cmd test
```

测试将真实的 Cordis、DSH `SystemPrompt` 和 `ToolsService` 加载到同一个 Node 进程中，检查工具的注册、参数错误、执行结果、输出格式、取消和卸载。也可以在该目录直接检查已有样例。

```powershell
node --input-type=module -e "import { SvgInspector } from './dist/SvgInspector.js'; import { readFileSync } from 'node:fs'; console.log(new SvgInspector().inspect(readFileSync('../examples/complex.svg','utf8')))"
```

`complex.svg` 的画布为 1280 × 900，包含 130 个元素，其中 17 个是分组。`other.svg` 会提示第 3 行的矩形缺少 `id`。

## 接入 DSH

本地测试使用 `@deepseek-ai/dsh-tools@0.2.2-rc.5` 和 `@deepseek-ai/cordis@4.1.0`。若已安装匹配版本的 DSH CLI，编译后从仓库根目录执行以下命令，将本地插件链接到独立的 `svg-lab` 配置。配置层声明见 [DSH 插件打包与安装说明](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/develop/basic/publish.md)。

```powershell
dsh plugin --profile svg-lab add ./dsh-plugin
dsh --profile svg-lab --dump-config
dsh --profile svg-lab
```

在配置输出中查找 `dsh-svg-inspector`，再用已配置模型的会话试用示例。移除插件可执行 `dsh plugin --profile svg-lab remove dsh-svg-inspector`。本次验证覆盖进程内调用，未连接模型或发布到市场。

## 设计与检查范围

参考 [dsh-find-plugin 的工具注册方式](https://github.com/awesome-dsh-plugin/dsh-find-plugin/blob/main/src/index.ts) 和 [DSH 工具开发教程](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/develop/basic/tool.md)，`src/index.ts` 通过 `inject` 声明对 `tools` 的依赖，将 `SvgInspector` 的检查结果按输出模式交给 DSH。`SvgInspector` 独立解析 XML，不依赖 CLI 运行时。

- `svg` 参数只接收完整源码。工具不访问文件、网络或执行 SVG 中的脚本。XML 不完整、根元素错误或包含 DOCTYPE 时，工具返回 `INVALID_ARGS`。
- `width` 和 `height` 保留属性原值，缺失时为空字符串。`total` 和 `tags` 包括分组及其子部件，不计根元素、注释和文本节点。
- 检查缺失或重复的 `id`、超出 CLI 基础图形集合的元素，以及标有 `data-kind="box"` 的组是否含有对应的直接子部件。`issueCount` 为问题总数，`issues` 按文档顺序最多列出 20 条。
- 工具不校验每个几何参数、样式或渲染效果。检查结果为空时，仍需通过 CLI 的 `read` 验证实际导入。

## AI 协作复核

1. 用同名部件位于其他层级的反例检查 AI 给出的匹配逻辑。只有直属的 `rect#<id>-rect` 和 `text#<id>-label` 才满足组合要求，标签类型也要匹配。
2. 用未闭合的 SVG 实测，解析器原始错误重复显示标签失配信息。改为向模型报告 XML 出错行号，并通过 DSH 参数错误返回，便于修正输入后重试。
