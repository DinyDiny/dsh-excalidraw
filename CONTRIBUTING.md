<p align="center">
  <b>English</b> · <b>中文</b> — both languages are welcome in issues, discussions and pull requests.
</p>

# Contributing to dsh-excalidraw

Thanks for taking a look. This is a small, deliberately boring codebase: two halves that talk through one contract, and a pure renderer both of them share.

## Ground rules

- **`docs/CONTRACT.md` is normative.** Changing a route, a scene-store rule or a config key means changing the contract in the same pull request, plus the tests that pin it.
- **Never edit `client.js` by hand.** It is generated from `src/` by `scripts/build-client.mjs`; a stale bundle fails `npm test`. Edit the sources and run `npm run build`.
- **The renderer stays pure and deterministic.** `src/renderer.mjs` is used by the sidebar tab, the file viewer, the export tool and the fidelity tests — no DOM, no network, no `Date.now()` in output.
- **The suite must stay offline.** No network, no `~/.dsh`, no user font directory. Tests that need a host are stubbed under `test/stubs/`.

## Setup

```sh
npm install
npm run build      # fonts data → editor assets → client.js
npm test           # fonts --check + node --test
```

Node.js `>= 22.19` is required. The suite is zero-dependency; the build needs `esbuild`, `@excalidraw/excalidraw` and React (dev dependencies only).

## Where things live

| Path | Notes |
| --- | --- |
| `index.js`, `lib/` | Host half: cordis plugin, routes, tools, store, MCP, fonts |
| `src/client.mjs` | `conversation.view` and better-sidebar integration |
| `src/editor/` | The right-sidebar editor tab (the only place that imports Excalidraw) |
| `src/renderer.mjs` | Deterministic scene → SVG |
| `src/fonts-data.mjs` | Generated from `fonts/MANIFEST.json`; `node scripts/gen-fonts-data.mjs --check` |
| `scripts/` | Build, asset copy, font generation, CLI renderer |
| `docs/` | Contract, design, fidelity, per-half implementation notes |

## Pull requests

1. Keep the change focused; describe the user-visible effect in the PR.
2. If you touched `src/`, run `npm run build` and commit the regenerated `client.js`.
3. Run `npm test`. On Windows a handful of tests assert POSIX paths or rename over an open file and fail for environmental reasons — note that in the PR if it is all you see.
4. If you changed rendering, include a before/after measurement or a scene file; `npm run render -- <scene.json> <out.svg>` is the quickest way to share one.
5. Bilingual copy (UI strings, docs) should land in both languages: `locale/en.json` + `locale/zh.json`, and this README pair.

## Releasing

Releases are one command:

```sh
node scripts/release.mjs patch     # or minor / major / x.y.z
```

The script builds, bumps `package.json` + `package-lock.json`, commits, publishes
`dsh-excalidraw-plus`, waits for the registry tarball, tags, pushes and opens the
GitHub release. Add `--dry-run` to print the plan, `--tests` to run the suite, or
`--otp=<code>` for authenticator-app accounts.

Publishing needs npm auth. This account uses a security key, so the CLI cannot
answer the 2FA prompt headlessly — keep a granular access token with **bypass 2FA**
in `~/.npmrc` (never in the repository). The plugin is already listed in
awesome-dsh-plugin, so version bumps need no catalog PR; the market index rebuilds
from npm automatically.

## Reporting bugs

Include the output of `GET /excalidraw/api/health`, the DSH version, the OS, and — for rendering problems — the scene file or a minimal JSON document that shows it. `.dsh/excalidraw/client-diagnostic.log` collects the browser-side side of connection problems.

---

# 参与贡献

欢迎看看代码，也欢迎用中文提 issue、参与讨论或提交 PR。这是一个刻意做得很“无聊”的小代码库：两半通过同一份约定通信，共享一个纯函数渲染器。

## 基本规则

- **`docs/CONTRACT.md` 是规范。** 改路由、场景存储规则或配置键，就要在同一个 PR 里改约定，并补上锁定它的测试。
- **不要手改 `client.js`。** 它由 `scripts/build-client.mjs` 从 `src/` 生成；过期的 bundle 会让 `npm test` 失败。改源码，再跑 `npm run build`。
- **渲染器保持纯函数、确定性。** `src/renderer.mjs` 同时被侧边栏、文件查看器、导出工具和保真度测试使用——不碰 DOM、不联网、输出里不出现 `Date.now()`。
- **测试必须离线。** 不联网、不碰 `~/.dsh`、不碰用户字体目录。需要宿主的部分在 `test/stubs/` 里打桩。

## 开发环境

```sh
npm install
npm run build      # 字体数据 → 编辑器资源 → client.js
npm test           # 字体检查 + node --test
```

需要 Node.js `>= 22.19`。测试零依赖；构建需要 `esbuild`、`@excalidraw/excalidraw` 和 React（都只是 devDependencies）。

## 目录说明

| 路径 | 说明 |
| --- | --- |
| `index.js`、`lib/` | 宿主一半：cordis 插件、路由、工具、存储、MCP、字体 |
| `src/client.mjs` | `conversation.view` 与 better-sidebar 的集成 |
| `src/editor/` | 右侧边栏编辑器标签页（唯一引入 Excalidraw 的地方） |
| `src/renderer.mjs` | 确定性的“场景 → SVG” |
| `src/fonts-data.mjs` | 由 `fonts/MANIFEST.json` 生成；`node scripts/gen-fonts-data.mjs --check` |
| `scripts/` | 构建、资源拷贝、字体生成、命令行渲染 |
| `docs/` | 约定、设计、保真度、各半实现笔记 |

## 提 PR

1. 改动尽量聚焦，在 PR 里写清楚用户能看到的变化。
2. 动了 `src/` 就跑 `npm run build`，并把重新生成的 `client.js` 一起提交。
3. 跑 `npm test`。Windows 上有少数用例断言 POSIX 路径或对打开中的文件做 rename，会因环境原因失败——如果只看到这些，在 PR 里说明即可。
4. 改了渲染就附上前后对比或一个场景文件；`npm run render -- <scene.json> <out.svg>` 是最快的分享方式。
5. 双语文案（界面字符串、文档）两边都要落地：`locale/en.json` + `locale/zh.json`，以及这一对 README。

## 发布

发布只要一条命令：

```sh
node scripts/release.mjs patch     # 也可以 minor / major / x.y.z
```

脚本会依次构建、改 `package.json` + `package-lock.json`、提交、发布
`dsh-excalidraw-plus`、等待 registry 上的 tarball、打 tag、推送并创建 GitHub
release。加 `--dry-run` 只打印计划，加 `--tests` 跑测试，验证器 App 用户加
`--otp=<验证码>`。

发布需要 npm 认证。这个账号用的是安全密钥，命令行无法在无交互环境里完成 2FA 提示——
把带 **bypass 2FA** 的 granular token 放在 `~/.npmrc`（不要放进仓库）。插件已经
收录在 awesome-dsh-plugin，日常发版不需要再提列表 PR；市场索引会从 npm 自动重建。

## 报 Bug

附上 `GET /excalidraw/api/health` 的输出、DSH 版本、操作系统；如果是渲染问题，再附场景文件或能复现的最小 JSON。`.dsh/excalidraw/client-diagnostic.log` 里记录了连接问题在浏览器侧的那一半。
