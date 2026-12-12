# 第一部分 · SVG 文件标记与原生大纲

从仓库根执行 `cd vscode-extension`、`npm ci`、`npm test`。用 VS Code 打开这个子目录，按 F5 选择 Run SVG Outline。初次启动后等扩展完成激活，展开资源管理器中的 Outline。若 SVG 默认以图片打开，选择“重新打开编辑器的方式 → 文本编辑器”。修改扩展代码后用 `npm run build` 重新编译并重启调试。

## 实验观察

在独立配置的 VS Code 1.135.0 中，先打开 [example.svg](../vscode-extension/sample/example.svg)。编辑器将它识别为 XML，原生大纲提示 [No symbols found](images/vscode-before.png)。

启用扩展后，文件名右侧出现 `[]`。名为 `assets.svg` 的目录与普通文本文件均无标记。整个过程只读取文件类型。

![文件与目录的标记对照](images/vscode-svg-badge.png)

点击 `rect#start`，光标定位至第 3 行第 6 列的标签名。两个没有 id 的 `text` 保留原名，`g#result` 下的子节点按源码嵌套。

![点击大纲定位第 3 行](images/vscode-svg-outline.png)

在未保存的编辑缓冲区中，将 start 中间插入 t，大纲更新为 [rect#sttart](images/vscode-edited.png)。在属性值内继续插入非法的左尖括号，[大纲暂时清空](images/vscode-incomplete.png)。连续撤销两次后原节点恢复，扩展宿主仍在运行。自动测试另覆盖同一行多元素、跨行、中文和非 BMP 字符前后的偏移。

## 宿主与设计模式

1. [activate](../vscode-extension/src/extension.ts) 注册两个提供者，并把返回的 Disposable 放进扩展上下文。VS Code 负责激活、刷新、选择、跳转和释放注册。插件无需自行绘制视图。
2. [SvgFileDecoration](../vscode-extension/src/SvgFileDecoration.ts) 实现 FileDecorationProvider。Explorer 请求某个 URI 的附加信息，插件检查扩展名及文件类型，再返回徽标。与经典 Decorator 一样，已有对象的展示增加了信息，原文件不变。经典装饰器包装同一接口的组件并转发操作，这里提供者没有包装文件节点，由 VS Code 合成多个来源的展示结果。
3. 从 Adapter 的角度，提供者把 URI 和文件系统查询结果转成宿主期望的 FileDecoration。更直接的适配例子是 [SvgSymbolProvider](../vscode-extension/src/SvgSymbolProvider.ts)，它组合 SvgOutline，接收 TextDocument，把解析树转成 DocumentSymbol，使用 positionAt 将起止偏移转换为 range 和 selectionRange。宿主重新请求时读取当前文本，所以未保存的编辑也能显示。

## 与 Phase 1 的复用取舍

CLI 读入缺 id 的文件会补名，且只接受规定的图形和属性。在大纲里这样做会出现源码中不存在的名称，合法的带额外属性的 SVG 也可能被拒绝。编辑模型不保存标签的结束偏移，tree 只输出字符串。因此保留深度优先遍历的思路，独立用 saxes 的开闭标签事件和栈保存元素范围。XML 解析出错时丢弃本次尚未完成的树，下一次请求重新解析。扩展无需安装 CLI。
