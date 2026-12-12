# SVG 编辑器 · Lab1 Phase 2

**项目仓库与提交分支**　[https://github.com/fggf233/AdvancedSE/tree/lab2](https://github.com/fggf233/AdvancedSE/tree/lab2)

[实验报告](doc/README.md) · [验收版本 p2](https://github.com/fggf233/AdvancedSE/tree/p2) · [作业要求](phase_cli_2-研-1.md) · [Phase 1 报告](https://github.com/fggf233/AdvancedSE/blob/lab1/doc/README.md)

| 项目 | 功能 | 说明 |
|---|---|---|
| VS Code 扩展 | 给 SVG 文件添加 `[]`，在原生大纲显示层级并跳转源码 | [启动与实测截图](doc/vscode.md) |
| SVG CLI | 19 条原命令、6 种基础图形，以及 stats、dir、box 和两种树标签 | [装配、测试和设计决策](doc/README.md) |
| DSH 插件 | 调用 inspect_svg 检查元素、id 及复合图形部件 | [使用示例与安装](dsh-plugin/README.md) |

## 快速运行

安装 Node.js 22 或更新版本，在仓库根目录执行以下命令。

```powershell
npm.cmd ci
.\scripts\run.cmd cli
```

Windows 下也可以用 `.\scripts\run.cmd cli --config plugins.config.json` 验证配置装配，或用 `.\scripts\run.cmd cli --base` 只加载基础功能。脚本优先使用已存在的本地 Node 环境，克隆仓库需要自行安装 Node。其他系统使用 `npm ci` 和 `npm run cli`。

进入 CLI 后粘贴以下命令。执行两次 tree 可以观察保存前后的星号，undo 后标题恢复。

```text
init 800 600
create box n1 120 100 160 60 "开始"
create box n2 520 100 160 60 "处理数据"
create line arrow1 280 130 520 130 black
group flowchart n1 n2 arrow1
stats
set n2 fill #f5a623
tree
save flowchart-box.svg
set n2 label "处理数据 v2"
undo
tree
```

按 Ctrl+C 退出后，在 PowerShell 中执行 `Start-Process .\flowchart-box.svg` 查看保存结果。也可直接打开已有的 [130 元素复杂样例](examples/complex.svg)。

## 运行测试

```sh
npm test
node scripts/verify-transcripts.mjs
node scripts/verify-assembly.mjs
node scripts/metrics.mjs final p2 --check
npm ci --prefix vscode-extension
npm test --prefix vscode-extension
npm ci --prefix dsh-plugin
npm test --prefix dsh-plugin
```

Windows 可用 `.\scripts\run.cmd test` 运行 CLI 测试。差异及度量检查需要完整 Git 历史和标签。详见[会话记录](doc/transcript/README.md)及[代码度量](docs/metrics/README.md)。
