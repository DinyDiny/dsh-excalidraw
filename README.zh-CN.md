<p align="center">
  <a href="https://github.com/DinyDiny/dsh-excalidraw">
    <img src="docs/assets/banner.svg" alt="dsh-excalidraw —— 放进 DSH 右侧边栏的真 Excalidraw 编辑器" width="100%">
  </a>
</p>

<p align="center">
  <a href="LICENSE"><img alt="许可证：MIT" src="https://img.shields.io/badge/license-MIT-4d6bfe.svg"></a>
  <img alt="Node.js ≥ 22.19" src="https://img.shields.io/badge/node-%E2%89%A522.19-4d6bfe.svg">
  <img alt="DSH 0.2.x" src="https://img.shields.io/badge/DSH-0.2.x-4d6bfe.svg">
  <a href="https://www.npmjs.com/package/dsh-excalidraw-plus"><img alt="npm" src="https://img.shields.io/npm/v/dsh-excalidraw-plus?color=4d6bfe"></a>
  <img alt="界面：English / 中文" src="https://img.shields.io/badge/UI-English%20%2F%20%E4%B8%AD%E6%96%87-4d6bfe.svg">
</p>

<p align="center">
  <a href="README.md">English</a> · <b>简体中文</b>
</p>

<p align="center">
  <b>画出来，别描述。</b><br>
  把真正的 Excalidraw 编辑器放进 DSH 右侧边栏——每张图都是工作区里的一个文件，智能体读到的就是你眼前这张图。
</p>

---

## 为什么做这个

画图是解释一个系统最快的方式，却也是塞进智能体上下文最慢的方式。常见的循环是：截图，或者写一大段“左边一个框、右边一个箭头”的文字，然后智能体回一句“不是那个框”。

`dsh-excalidraw` 把这个循环里的“翻译”步骤直接删掉。你在熟悉的 Excalidraw 画布里画，位置就在 DSH 的右侧边栏。场景以普通的 `.excalidraw` 文件存进工作区——这是 Excalidraw、git、你的编辑器和智能体都能直接读懂的同一种格式。追问时，智能体读的是元素、颜色、标签和箭头；让它改图时，画布会带着你未保存的笔画重新加载。

不用截图来回粘贴，不需要 Excalidraw+ 账号；除非你主动从 Excalidraw+ 拉取，否则没有任何东西离开你的机器。

## 目录

- [功能](#功能)
- [环境要求](#环境要求)
- [安装](#安装)
- [60 秒上手](#60-秒上手)
- [场景存在哪里](#场景存在哪里)
- [工作原理](#工作原理)
- [智能体工具](#智能体工具)
- [HTTP API](#http-api)
- [配置项](#配置项)
- [Excalidraw+（可选）](#excalidraw可选)
- [导出](#导出)
- [开发](#开发)
- [已知限制](#已知限制)
- [排错](#排错)
- [文档](#文档)
- [许可证](#许可证)

## 功能

- **真编辑器，不是预览器。** 侧边栏标签页挂载的是真正的 `@excalidraw/excalidraw`：Excalidraw 自带的工具、形状、箭头绑定、文本、frame、图片和导出选项全都在。
- **有节制的自动保存。** 编辑防抖后原子写入并递增版本号；平移、缩放、选中从不触发保存，所以闲置的标签页一个字节都不会写，也不会假装“有未保存的更改”。
- **场景就是工作区里的文件。** 场景存放在 `<工作区>/.dsh/excalidraw/`，就是普通 JSON。可以 diff、可以提交、可以用 Excalidraw 官方应用打开，也可以交给任何别的工具。
- **双向实时。** 无论谁改了文件——智能体工具、你的编辑器、`git checkout`——打开着的画布都会接收改动。如果你手上有未保存的笔画，它会提示“加载新版本”，而不是把它们丢掉。
- **几乎零成本的只读视图。** Chat / 轨迹旁边的 `Excalidraw` 视图用同一个场景渲染 SVG，靠的是一个确定性、约 400 行的渲染器：不加载编辑器包，不需要拉字体，原版 DSH 也能用。
- **工具栏里的场景管理。** 切换场景、新建场景、删除当前场景（文档、meta 附属文件和导出的 SVG 一起删），删除用内联确认，不会误触。
- **双语界面，按设备记忆。** 默认跟随 DSH 的语言，也可以固定为简体中文或 English。Excalidraw 自带的 55 种语言都在包里，画布界面也跟着走。
- **字体自托管。** Excalidraw 的 Web 字体被复制进包内，由插件自己提供；渲染时不向第三方发任何请求。
- **替你干杂活的工具。** 导入本地文件、从 Excalidraw+ 拉取、聚焦标签页、导出可独立使用的 SVG——都是模型可以直接调用的工具。

## 环境要求

| 要求 | 说明 |
| --- | --- |
| **DSH** | `>= 0.2.1-rc.1 < 0.3.0`（`package.json` 里的 `dsh` engine 范围） |
| **Node.js** | `>= 22.19` |
| **侧边栏编辑器** | 需要 `dsh-better-sidebar` 才能拿到完整的编辑器标签页。原版 DSH 上仍然可以在 Chat / 轨迹旁边使用只读的 **Excalidraw** 视图。 |
| **Excalidraw+** | 可选。只有 `excalidraw_refresh` 需要它；导入本地场景和编辑都不需要账号。 |

## 安装

这个包是自包含的：`client.js`（Excalidraw + 插件本体，React 走 DSH 提供的外部模块）和编辑器字体都已提交，**安装时不需要构建**。

从 npm 安装：

```sh
dsh plugin --profile desktop add dsh-excalidraw-plus
```

从 GitHub 安装（跟进 `main` 最新代码）：

```sh
dsh plugin --profile desktop add "github:DinyDiny/dsh-excalidraw"
```

或者用本地已有的仓库：

```sh
git clone https://github.com/DinyDiny/dsh-excalidraw.git
dsh plugin --profile desktop add ./dsh-excalidraw
```

> npm 包名是 **`dsh-excalidraw-plus`**：裸名 `dsh-excalidraw` 属于这个项目所延续的上游。

CLI 提示时重启 DSH（或者接受插件管理器给出的重启提示）。包里的 `cordis.patch.yml` 会自己插入 `excalidraw` 这一行配置，不需要再配别的。

安装后可以这样确认：

```sh
curl http://127.0.0.1:<端口>/excalidraw/api/health
```

设置 → 插件 里会出现 **Excalidraw 设计图** 这一行，带图标、描述和 **设置** 表单（对应下面的配置项）。

## 60 秒上手

1. **打开侧边栏。** 右侧边栏会多出一个 **Excalidraw** 标签页。打开它，直接画；工具栏会显示场景名和保存状态。
2. **说说你画了什么。** 在对话里问：

   > “这张图里的三个服务分别是干什么的？哪个在跟队列通信？”

   智能体会打开 `.dsh/excalidraw/architecture.excalidraw`，照着真实元素回答。
3. **让它改图。** 在对话里说：

   > “给重试路径加一个红色的虚线框，标上 'backoff 5s'。”

   智能体用 `excalidraw_import` 写回场景，标签页原地重载；你有未保存的笔画时，会先弹提示而不是直接覆盖。
4. **拿出去用。** `excalidraw_export` 会在场景旁边写出 `<slug>.svg`——字体已内嵌，可以直接放进 README 或幻灯片。

整个过程都不需要 Excalidraw+ 账号。如果你有，见 [Excalidraw+（可选）](#excalidraw可选)。

## 场景存在哪里

```text
<工作区>/
└── .dsh/excalidraw/
    ├── index.json                   # 版本号 + 场景列表 + 聚焦指针
    ├── architecture.excalidraw      # 场景文档（Excalidraw JSON）
    ├── architecture.meta.json       # slug、名称、来源、工具、更新时间
    └── architecture.svg             # 只有导出后才存在
```

- **文件就是唯一真相。** 工具栏写它，智能体读它，git diff 它。旧的 `<slug>.excalidraw.json` 依然会被读取和提供，但永远不会被改写。
- **写入是原子的**（先写临时文件再 `rename`）；`index.json` 的读改写跑在跨进程锁里，两个宿主同时写同一个工作区也不会丢条目、不会复用版本号。
- **`revision` 单调递增。** 标签页可见时，客户端只轮询约 200 字节的 `/rev` 接口，所以外部改动大约一秒内就会出现。
- **删除场景**会同时带走文档、meta 附属文件和导出的 SVG。
- 本仓库的 `.gitignore` 特意忽略了场景目录——那是每个工作区的运行时状态，不是插件源码。

## 工作原理

```mermaid
flowchart LR
  subgraph UI["DSH Web 界面"]
    direction TB
    ED["Excalidraw 编辑器<br/>右侧边栏标签页"]
    VIEW["Excalidraw 视图<br/>conversation.view · SVG"]
  end
  subgraph HOST["DSH 宿主 · cordis 插件"]
    direction TB
    API["/excalidraw/api/*"]
    STORE["场景存储<br/>原子写 · 版本号 · fs.watch"]
    TOOLS["智能体工具<br/>import · refresh · open · export"]
  end
  DISK[("<工作区>/.dsh/excalidraw/<br/>slug.excalidraw + index.json")]
  MCP["Excalidraw+ MCP"]
  OTHER["git · 编辑器 · 其他智能体"]

  ED -- "自动保存 / 版本轮询" --> API
  VIEW -- "版本轮询" --> API
  API <--> STORE
  STORE <--> DISK
  TOOLS <--> STORE
  TOOLS -. "仅 refresh" .-> MCP
  OTHER --> DISK
```

**宿主一半**（`index.js` + `lib/`）—— 一个 cordis 插件，注册 HTTP 路由、五个模型工具和按工作区划分的场景存储。存储负责索引、单调版本号、原子写入、跨进程锁，以及把外部改动收进来的 `fs.watch`（watch 不可用时降级为低频轮询）。

**客户端一半**（`client.js`，由 `src/` 构建）—— 一个模块加载器 bundle，挂载右侧边栏编辑器标签页（`ctx.betterSidebar.registerTab` 和原生 `sidebar.right.pane.tab` 插槽）以及 `conversation.view` 的 SVG 视图。Excalidraw 本身在第一次渲染标签页时才加载，所以从不打开编辑器的页面不付任何代价。编辑器自己菜单里的**画布背景**一行换成了预设色块 —— 「跟随主题」外加四款浅色、四款深色（纯白、纯黑都在其中），取代 Excalidraw 自带那五个被深色主题反相的色块 —— 深色的应用主题不再把所有图都压成深色画布。选择按设备记忆并随场景保存，只读视图也会用同一个底色。

**渲染器**（`src/renderer.mjs`）—— 一个纯函数、确定性的“场景 → SVG”，被只读视图、文件查看器、导出工具和保真度测试共用。它的输出和 Excalidraw 自己导出的结果做过逐像素对比，见 [`docs/FIDELITY.md`](docs/FIDELITY.md)。

## 智能体工具

| 工具 | 参数 | 作用 |
| --- | --- | --- |
| `excalidraw_import` | `{ path?, scene?, name?, slug? }` | 导入本地已有的场景——**工作区内**的 `.excalidraw`/`.json` 文件，或直接给一份 Excalidraw JSON 文档。**不需要 Excalidraw+ 账号。** |
| `excalidraw_refresh` | `{ sceneId?, name?, slug? }` | 从 Excalidraw+ MCP 服务器把场景拉到工作区存储。 |
| `excalidraw_open` | `{ slug? }` | 让界面打开或聚焦某个已存储的场景。 |
| `excalidraw_export` | `{ slug?, format? }` | 在场景旁边写出 `<scenesDir>/<slug>.svg`。 |
| `excalidraw_current` | `{ slug? }` | 读取编辑器标签页**当前正在显示**的场景（标签页会把选择上报到 `/excalidraw/api/active`），返回元素数量、类型分布和一份紧凑的元素摘要。`active: false` 表示没有标签页上报，只能退回到最新的场景。 |

每个工具都返回一个规范化结果（`ok`、`slug`、`file`，以及 `elements`、`revision`、`active`、`kinds` 等工具专属字段），并附带一段简短的文字投影，所以智能体可以连续操作，而不必把文件读回来。

## HTTP API

所有路由都在 DSH 的浏览器网关之后（`ctx.connection.requestRejection`），默认作用于调用方会话的工作区。

| 路由 | 方法 | 用途 |
| --- | --- | --- |
| `/excalidraw/api/health` | GET | 版本号、场景数量、MCP 状态 |
| `/excalidraw/api/scenes` | GET | 场景列表 |
| `/excalidraw/api/scene` | GET | 单个场景文档（ETag + 304） |
| `/excalidraw/api/save` | POST | 编辑器的自动保存（`{ session, slug, scene }`） |
| `/excalidraw/api/delete` | POST | 删除场景：文档、meta、导出 SVG、索引条目 |
| `/excalidraw/api/active` | POST / GET | 上报或读取编辑器标签页当前显示的场景（`{ session, slug, name? }`） |
| `/excalidraw/api/rev` | GET | 轻量版本轮询（含 `pollMs`） |
| `/excalidraw/api/focus` | GET | 最新的自动打开指针 |
| `/excalidraw/api/refresh` | POST | 从 Excalidraw+ 拉取 |
| `/excalidraw/api/diagnostic` | POST | 往 `<scenesDir>/client-diagnostic.log` 写一行浏览器侧事实 |
| `/excalidraw/editor-assets/` | GET | Excalidraw 自己的字体和样式表 |
| `/excalidraw/fonts/`、`/excalidraw/fonts-extra/` | GET | SVG 视图用的字体，以及配置了 `extraFontsDir` 时的额外字体 |

## 配置项

设置 → 插件 → **Excalidraw 设计图** → 设置，或直接改 profile 的 `cordis.patch.yml` 里 `excalidraw` 这一行：

| 键 | 默认值 | 含义 |
| --- | --- | --- |
| `mcpUrl` | `https://api.excalidraw.com/api/v1/mcp` | Excalidraw+ MCP 端点（仅 HTTP(S)） |
| `mcpToken` | `''` | Bearer 令牌；为空时依次回退到 `EXCALIDRAW_MCP_TOKEN`、profile 自己的 Excalidraw MCP 行 |
| `scenesDir` | `.dsh/excalidraw` | 场景目录，相对于会话工作区 |
| `pollIntervalMs` | `1500` | 客户端版本轮询间隔（限制在 500–10000） |
| `autoOpen` | `true` | 刷新/导入后让界面自动打开场景 |
| `maxSceneBytes` | `4194304` | 拒绝更大的场景文档（最小 1024） |
| `extraFontsDir` | `''` | 给 SVG 视图和导出用的自有字体目录 |

## Excalidraw+（可选）

只有 `excalidraw_refresh` 会和 Excalidraw+ MCP 服务器通信，凭据按下面的顺序解析：

1. 配置里的 `mcpToken`；
2. 环境变量 `EXCALIDRAW_MCP_TOKEN`；
3. 你的 profile 里已经给 `excalidraw` MCP 服务器配的 `Authorization: Bearer …` 头。

```sh
export EXCALIDRAW_MCP_TOKEN=...        # 对一个 shell 会话来说最省事
dsh web
```

然后直接说：

> “把这张图刷新到 Excalidraw：https://app.excalidraw.com/s/.../<sceneId>”

场景会落在 `<工作区>/.dsh/excalidraw/<slug>.excalidraw`，`autoOpen` 打开时标签页会自动出现。没有令牌也没关系，其他功能照常——用 `excalidraw_import` 就行。

## 导出

- **智能体侧：** `excalidraw_export` 在场景旁边写出 `<slug>.svg`，场景用到的字体已经内嵌，并附带许可证说明。
- **标签页侧：** 工具栏的 **SVG** 按钮下载同样自包含的 SVG；**PNG** 在浏览器里栅格化，最高 2 倍、长边封顶 2048 px。
- 从对话打开的只读视图也提供 SVG / PNG 导出。

## 开发

```sh
npm install
npm run build     # 字体数据 → 编辑器资源 → client.js
npm test          # 零依赖测试：字体检查 + node --test
npm run render -- test/fixtures/app-scene.json /tmp/scene.svg
```

| 路径 | 内容 |
| --- | --- |
| `index.js`、`lib/` | 宿主一半：路由、工具、存储、MCP、令牌解析、字体 |
| `src/client.mjs` | 只读 `conversation.view` 与 better-sidebar 的集成 |
| `src/editor/` | 右侧边栏编辑器标签页及其样式 |
| `src/renderer.mjs` | 确定性的“场景 → SVG”渲染器 |
| `src/fonts-data.mjs` | 生成的字体表（`npm test` 会校验） |
| `client.js` | **生成产物**——不要手改，改完源码跑 `npm run build` |
| `scripts/` | 构建、字体生成、编辑器资源拷贝、命令行渲染 |
| `test/` | `node --test` 测试套件，含 fixtures 和 stub |
| `docs/` | 约定、设计、保真度测量、各半实现笔记 |

测试刻意做到“跑起来很无聊”：不联网、不碰 `~/.dsh`、不碰用户字体目录。在 Windows 上，少数测试断言的是 POSIX 路径或对打开中的文件做 rename，会因环境原因失败；在 Linux/macOS 上整套是绿的。

## 已知限制

- 没有会话时右侧边栏没有落点，"新会话"首页什么都不显示。
- 侧边栏布局存在每个会话的 `localStorage` 里，不跨设备同步。
- Excalifont（Excalidraw 默认的手写体）不能随包分发。Excalidraw 自己的字体栈会回退，包里带的是 Virgil、Comic Shanns、Lilita One、Xiaolai 等；需要 Excalifont 时把 `extraFontsDir` 指向你自己的副本。
- 编辑器让客户端 bundle 多了约 4.8 MiB。它在页面加载时解析，第一次渲染标签页时才初始化；不打开标签页就不会挂载任何东西。
- 没有打包“Mermaid 转 Excalidraw”，所以那一个 Excalidraw 对话框不可用。
- SVG 视图里图片元素画成占位框；编辑器里显示正常。

## 排错

**侧边栏没有标签页。** 完整的编辑器标签页来自 `dsh-better-sidebar`。没有它就用 Chat / 轨迹旁边的 **Excalidraw** 视图——同一个存储、同一批场景。装完任意一个后重启 DSH。

**视图显示“还没有场景”。** 让智能体导入或刷新一个场景，或者在标签页的场景切换器里新建一个。`GET /excalidraw/api/health` 会告诉你场景目录、版本号以及有没有配到令牌。

**改了图，别处没反应。** 检查 `pollIntervalMs`，并确认标签页是可见的——客户端只在挂载时轮询。如果是插件外部替换了文件，画布会提示你加载新版本。

**令牌是从哪读的？** 配置 → `EXCALIDRAW_MCP_TOKEN` → profile 里 `excalidraw` 那条 MCP 行，顺序如此，不会再看别处。

**Windows 上测试失败。** 属于预期：套件里有断言 POSIX 路径和原子 rename 语义的用例。它们在未改动的发布包里同样失败；产品路径由同一批测试在 Linux/macOS 上覆盖。

## 文档

| 文档 | 内容 |
| --- | --- |
| [`docs/CONTRACT.md`](docs/CONTRACT.md) | 两半共同遵守的规范线协议 |
| [`docs/DESIGN.md`](docs/DESIGN.md) | 为什么插件是这个形状 |
| [`docs/FIDELITY.md`](docs/FIDELITY.md) | 渲染器相对 Excalidraw 自身导出的测量结果 |
| [`docs/HOST-NOTES.md`](docs/HOST-NOTES.md)、[`docs/CLIENT-NOTES.md`](docs/CLIENT-NOTES.md)、[`docs/RENDERER-NOTES.md`](docs/RENDERER-NOTES.md) | 各半的实现笔记 |
| [`docs/PUBLISHING.md`](docs/PUBLISHING.md) | 打包、npm 发布、社区目录收录 |
| [`TUTORIAL.md`](TUTORIAL.md) | 从一张图到侧边栏实况的分步教程 |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | 基本规则、开发环境与 PR 清单 |

## 许可证

[MIT](LICENSE)。Excalidraw 同样是 MIT；随包分发的字体保留各自的许可证——见 [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)、[`fonts/`](fonts/) 和 [`assets/excalidraw/fonts/`](assets/excalidraw/fonts/)。

<p align="center">
  <sub>为 <a href="https://github.com/deepseek-ai">DeepSeek Harness</a> 而做 · 画点什么，然后问它。</sub>
</p>
