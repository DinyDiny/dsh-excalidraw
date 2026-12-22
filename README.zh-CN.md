<p align="center">
  <a href="https://github.com/DinyDiny/dsh-excalidraw">
    <img src="docs/assets/banner.svg" alt="dsh-excalidraw —— 放进 DSH 右侧边栏的真 Excalidraw 编辑器" width="100%">
  </a>
</p>

<p align="center">
  <a href="LICENSE"><img alt="许可证：MIT" src="https://img.shields.io/badge/license-MIT-4d6bfe.svg"></a>
  <img alt="Node.js ≥ 22.19" src="https://img.shields.io/badge/node-%E2%89%A522.19-4d6bfe.svg">
  <a href="https://www.npmjs.com/package/dsh-excalidraw-plus"><img alt="npm" src="https://img.shields.io/npm/v/dsh-excalidraw-plus?color=4d6bfe"></a>
</p>

<p align="center">
  <a href="README.md">English</a> · <b>简体中文</b>
</p>

<p align="center">
  <b>画出来，别描述。</b><br>
  把真正的 Excalidraw 编辑器放进 DSH 右侧边栏 —— 每张图都是工作区里的一个文件，智能体读到的就是你眼前这张图。
</p>

---

## 快速开始

```sh
dsh plugin --profile desktop add dsh-excalidraw-plus
```

CLI 提示时重启 DSH，打开右侧边栏的 **Excalidraw**，直接画。然后在对话里问：

> 「这张图里有哪三个服务？哪个在和队列通信？」

也可以从仓库安装：

```sh
dsh plugin --profile desktop add "github:DinyDiny/dsh-excalidraw"   # main 最新
dsh plugin --profile desktop add ./dsh-excalidraw                   # 本地 clone
```

> npm 包名是 **`dsh-excalidraw-plus`**：裸名 `dsh-excalidraw` 属于本插件的上游项目，见[致谢](#致谢)。

## 你会得到什么

- **真编辑器，不是查看器。** 侧边栏 tab 挂载的就是 `@excalidraw/excalidraw`：全部工具、图形、箭头绑定、文本、frame、图片和导出选项。
- **已保存的场景是标签页。** 工作区里的每个场景都是编辑器顶部的一枚横向标签，点一下即可打开，`+` 新建。新开编辑器会直接载入最新的已保存场景（或智能体指定的那个），不会再出现「名字是别的文件、画布却是空白」的幽灵场景。
- **从文件树打开已保存的文件。** 在 DSH 0.3+ 的工作区文件面板里点击任意 `.excalidraw` 文件，就会用这个编辑器打开；编辑自动写回同一个文件：没有未保存修改时会自动采纳外部改动，有未保存修改时则弹出重新载入提示，绝不覆盖你正在画的内容。
- **场景就是普通文件。** `<workspace>/.dsh/excalidraw/<slug>.excalidraw` 是标准 Excalidraw JSON —— 可以 diff、提交、用 Excalidraw 打开，智能体也直接读。
- **双向实时。** 编辑防抖后原子写入、版本号单调递增；反过来你从任何地方改文件，打开的画布会自动采纳，并询问是否保留尚未保存的笔画。
- **零成本的只读视图。** 对话视图里的 **Excalidraw** 用同一个纯 SVG 渲染器，不加载编辑器 bundle，原生 DSH 也能看。
- **五个智能体工具**：导入、从 Excalidraw+ 刷新、打开、导出，以及读取「编辑器此刻正在显示的场景」。
- **自带字体、双语界面**（跟随 DSH 语言，或固定简体中文 / English）、**画布背景预设**（跟随主题 + 四浅四深，含纯白与纯黑）。
- **提示词注入默认关闭。** 工具栏的 **DSH可读** 开关决定插件是否告诉智能体这块画布的存在；打开之前，插件不会向系统提示词注入任何内容。

## 日常用法

| 想做 | 怎么做 |
| --- | --- |
| 问这张图 | 直接问。智能体读的是编辑器当前显示的场景（`excalidraw_current`），没有就取最新的一张。 |
| 改这张图 | 让它改，或自己在 tab 里改 —— 写的是同一个文件。 |
| 导入现成的图 | `excalidraw_import` 给工作区里的 `.excalidraw` / `.json` 路径，或直接给 JSON 文档。不需要账号。 |
| 打开已保存的文件 | 在左侧文件面板点击 `.excalidraw` 文件，或用 `excalidraw_open` 指定场景 slug。 |
| 发布这张图 | `excalidraw_export` 在场景旁写 `<slug>.svg`；tab 里的 SVG/PNG 按钮等价。 |
| 从 Excalidraw+ 拉取 | 可选：`excalidraw_refresh`，token 放在 `mcpToken`、`EXCALIDRAW_MCP_TOKEN`，或 profile 里已有的 Excalidraw MCP 行。 |

## 场景文件

```text
<workspace>/.dsh/excalidraw/
├── index.json                 # 版本号、场景列表、焦点指针
├── architecture.excalidraw    # 场景文档（Excalidraw JSON）
└── architecture.meta.json     # slug、名称、来源、更新时间
```

写入是原子的，索引有跨进程锁，版本号单调递增 —— tab 和视图轮询这个版本号，所以外部改动大约一秒内出现。

## 智能体工具

| 工具 | 参数 | 作用 |
| --- | --- | --- |
| `excalidraw_import` | `{ path?, scene?, name?, slug? }` | 存入本地或内联场景。 |
| `excalidraw_refresh` | `{ sceneId?, name?, slug? }` | 从 Excalidraw+ MCP 服务器拉取场景。 |
| `excalidraw_open` | `{ slug? }` | 在 tab 里打开或聚焦某个场景。 |
| `excalidraw_export` | `{ slug?, format? }` | 在场景旁写 `<slug>.svg`。 |
| `excalidraw_current` | `{ slug? }` | 读编辑器此刻显示的场景；没有则取最新。 |

## 配置

设置 → 插件 → **Excalidraw 设计图**，或 profile 的 `cordis.patch.yml` 里 `excalidraw` 那一行：

| 键 | 默认值 | 含义 |
| --- | --- | --- |
| `mcpUrl` | `https://api.excalidraw.com/api/v1/mcp` | Excalidraw+ MCP 端点 |
| `mcpToken` | `''` | Bearer token；回落到 `EXCALIDRAW_MCP_TOKEN`，再回落到 profile 里的 Excalidraw MCP 行 |
| `scenesDir` | `.dsh/excalidraw` | 场景目录（相对工作区） |
| `pollIntervalMs` | `1500` | 版本轮询间隔（500–10000） |
| `autoOpen` | `true` | 刷新/导入时是否请求 UI 打开场景 |
| `maxSceneBytes` | `4194304` | 拒绝更大的场景文档 |
| `promptSection` | `false` | 是否向智能体的系统提示词注入画布说明（工具栏「DSH可读」开关），默认关闭 |
| `extraFontsDir` | `''` | 只读视图与导出使用的自定义字体目录 |

## 环境要求

- **DSH** `>= 0.2.1-rc.1 < 0.4.0`。编辑器 tab 与工作区文件打开依赖 DSH 0.3+ 的右侧边栏；只读 SVG 视图在原生 DSH 上就能用（0.2.x 请用 `excalidraw_open` / `excalidraw_import` 打开场景库中的场景）。
- **Node.js** `>= 22.19`。
- **Excalidraw+** 可选 —— 只有 `excalidraw_refresh` 需要。

## 致谢

这个插件站在两个开源项目上，功劳都属于它们：

- **[tokenaissance/dsh-excalidraw](https://github.com/tokenaissance/dsh-excalidraw)**（MIT）—— 本插件脱胎于这个 DSH 插件：它在侧边栏里渲染 Excalidraw 场景，并通过 MCP 从 Excalidraw+ 刷新。本仓库最初就是它的 fork，思路、场景刷新这条路径以及整体形态都来自原作者的工作。npm 裸名 `dsh-excalidraw` 始终属于上游项目，本仓库以 `dsh-excalidraw-plus` 发布，是出于尊重，而不是去抢这个名字。
- **[Excalidraw](https://github.com/excalidraw/excalidraw)**（MIT）—— 我们嵌入的编辑器、`.excalidraw` 格式，以及随包分发的字体。字体各自的许可见 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)。

## 开发

```sh
npm install
npm run build     # 字体数据 → 编辑器资源 → client.js
npm test          # 零依赖测试
```

`client.js` 是生成文件，不要手改。更细的材料在 [`docs/`](docs/)：协议 [契约](docs/CONTRACT.md)、[设计](docs/DESIGN.md)、渲染器[保真度](docs/FIDELITY.md)、两半的实现笔记和[发布流程](docs/PUBLISHING.md)。[`TUTORIAL.md`](TUTORIAL.md) 是从零到侧边栏的完整走查。

## 许可证

[MIT](LICENSE)。Excalidraw 同样是 MIT；随包分发的字体保留各自许可。
