# CLI 会话验收

在仓库根目录运行 `npm run build`，再运行 `node scripts/verify-transcripts.mjs`。脚本用 Node 直接启动编译后的 CLI，避免 npm 日志和启动脚本切换工作目录影响比较。

| 输入 | 使用的插件 | 检查内容 |
|---|---|---|
| `cli-1.txt` | 仅内置 | Phase 1 第 6 节完整会话，外部文件为 `other.svg` |
| `cli-regression.txt` | 仅内置 | 补充 help、canvas、scale、addto、ungroup、front、back、show 等命令 |
| `cli-2.txt` | 启用可选插件 | Phase 1 第 6.1 节版本 B，包含两个 box 的组合、编辑、撤销与保存 |
| `cli-3.txt` | 启用可选插件 | 初始化前与撤销后执行 dir，并检查 stats 对 box 内部叶子的统计及 redo 是否仍可用 |

每份输入只含命令和注释，预期输出保存在同名 `.expected.txt` 文件中。基础会话以 `final`（`cb2e829`）的 CLI 实际输出为准，包含启动行和预期错误。前两份快照采集于重构前，当时 `src/`、编译配置和依赖文件与 `final` 一致。可用 `--base-only` 单独检查它们。若另有编译好的 `final` 检出目录，可在脚本后追加 `--final-entry <该目录下的dist/src/main.js路径>`，以相同输入复核这两份快照。

方式 A 对基础会话使用 `--base`，对扩展会话使用默认代码装配。方式 B 分别使用 `--config doc/transcript/base.config.json` 与 `--config plugins.config.json`，脚本将配置路径转为绝对路径。每对进程共用同一个临时工作目录。保存结果在下次运行前移出目录，输出在内存中按字节比较。dir 会话只读取目录中的固定条目，包含隐藏文件和带下级文件的子目录。

更新插件会话的预期输出时运行 `node scripts/verify-transcripts.mjs --record-plugins`，检查差异后再运行普通验收。此选项仍会检查两种装配的一致性、插件输出和保存结果，且不会改写基础快照。
