<p align="center">
  <a href="https://github.com/DinyDiny/dsh-excalidraw">
    <img src="docs/assets/banner.svg" alt="dsh-excalidraw — a real Excalidraw editor inside DSH's right sidebar" width="100%">
  </a>
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-4d6bfe.svg"></a>
  <img alt="Node.js ≥ 22.19" src="https://img.shields.io/badge/node-%E2%89%A522.19-4d6bfe.svg">
  <img alt="DSH 0.2.x" src="https://img.shields.io/badge/DSH-0.2.x-4d6bfe.svg">
  <a href="https://www.npmjs.com/package/dsh-excalidraw-plus"><img alt="npm" src="https://img.shields.io/npm/v/dsh-excalidraw-plus?color=4d6bfe"></a>
  <img alt="UI: English / 中文" src="https://img.shields.io/badge/UI-English%20%2F%20%E4%B8%AD%E6%96%87-4d6bfe.svg">
</p>

<p align="center">
  <b>English</b> · <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <b>Draw, don't describe.</b><br>
  A real Excalidraw editor in DSH's right sidebar — every scene is a file in your workspace, so the agent reads exactly the diagram you are looking at.
</p>

---

## Why this exists

Diagrams are the fastest way to explain a system — and the slowest thing to get into an agent's context. The usual loop is a screenshot, or a paragraph of prose describing boxes and arrows, followed by "no, the other box".

`dsh-excalidraw` closes that loop by removing the translation step. You draw in the same Excalidraw canvas you already know, inside DSH's right sidebar. The scene is saved as an ordinary `.excalidraw` file in the workspace — the one file format Excalidraw, git, your editor and the agent can all read. Ask a follow-up question and the agent reads the elements, colours, labels and arrows directly. Ask for a change and the canvas reloads with your strokes intact.

No screenshot round-trip. No Excalidraw+ account required. Nothing leaves your machine unless you explicitly pull from Excalidraw+.

## Contents

- [Features](#features)
- [Requirements](#requirements)
- [Install](#install)
- [60-second tour](#60-second-tour)
- [Where your drawings live](#where-your-drawings-live)
- [How it works](#how-it-works)
- [Agent tools](#agent-tools)
- [HTTP API](#http-api)
- [Configuration](#configuration)
- [Excalidraw+ (optional)](#excalidraw-optional)
- [Export](#export)
- [Development](#development)
- [Known limits](#known-limits)
- [Troubleshooting](#troubleshooting)
- [Documentation](#documentation)
- [License](#license)

## Features

- **A real editor, not a viewer.** The sidebar tab mounts the actual `@excalidraw/excalidraw` component: every tool, shape, arrow binding, text, frame, image and export option Excalidraw ships.
- **Autosave with intent.** Edits are debounced, written atomically and revision-bumped. Panning, zooming and selecting never save, so an idle tab writes nothing and never claims "unsaved changes".
- **Workspace-native scenes.** Scenes live in `<workspace>/.dsh/excalidraw/` as plain JSON. Diff them, commit them, open them in the Excalidraw app, or hand them to any other tool.
- **Two-way liveness.** Write the file from anywhere — an agent tool, your editor, `git checkout` — and the open canvas adopts the change. If you have unsaved strokes, it offers to load the new version instead of discarding them.
- **A read-only view that costs nothing.** The `Excalidraw` view beside Chat/Trajectory renders the same scenes as SVG with a deterministic, ~400-line renderer — no editor bundle, no fonts to fetch, works in a stock DSH.
- **Scene manager in the toolbar.** Switch between scenes, create a new one, or delete the current one (with its meta sidecar and exported SVG) from an inline confirmation.
- **Bilingual UI, per device.** Follow DSH's language automatically, or pin 简体中文 / English. Excalidraw's own 55 locales are bundled, so the canvas follows too.
- **Self-hosted fonts.** Excalidraw's web fonts are copied into the package and served by the plugin. No third-party request at render time.
- **Agent tools that do the boring parts.** Import a local file, pull from Excalidraw+, focus the tab, or export a self-contained SVG — all as first-class model tools.

## Requirements

| Requirement | Detail |
| --- | --- |
| **DSH** | `>= 0.2.1-rc.1 < 0.3.0` (the `dsh` engine range in `package.json`) |
| **Node.js** | `>= 22.19` |
| **Sidebar editor** | `dsh-better-sidebar` for the full editor tab. On a stock DSH you still get the read-only **Excalidraw** view next to Chat/Trajectory. |
| **Excalidraw+** | Optional. Needed only for `excalidraw_refresh`; local importing and editing work without any account. |

## Install

The bundle is self-contained: `client.js` (Excalidraw + the plugin, React left external) and the editor fonts are committed, so installing needs **no build step**.

From npm:

```sh
dsh plugin --profile desktop add dsh-excalidraw-plus
```

From GitHub, for the tip of `main`:

```sh
dsh plugin --profile desktop add "github:DinyDiny/dsh-excalidraw"
```

…or from a checkout you already have:

```sh
git clone https://github.com/DinyDiny/dsh-excalidraw.git
dsh plugin --profile desktop add ./dsh-excalidraw
```

> The npm package is **`dsh-excalidraw-plus`**: the bare name `dsh-excalidraw` belongs to the upstream project this one grew out of.

Restart DSH when the CLI asks (or accept the Plugin Manager's restart prompt). The bundle's own `cordis.patch.yml` inserts the `excalidraw` row — there is nothing else to configure.

Verify the install:

```sh
curl http://127.0.0.1:<port>/excalidraw/api/health
```

Settings → Plugins shows the row with its icon, description and a **settings** form for the options below.

## 60-second tour

1. **Open the sidebar.** The right sidebar gets an **Excalidraw** tab. Open it and draw — the toolbar shows the scene name and a save state.
2. **Say what you drew.** In the chat:

   > "What are the three services in this diagram, and which one talks to the queue?"

   The agent opens `.dsh/excalidraw/architecture.excalidraw` and answers from the actual elements.
3. **Ask for a change.** In the chat:

   > "Add a dashed red box around the retry path and label it 'backoff 5s'."

   The agent writes the scene with `excalidraw_import`; the tab reloads in place, keeping your unsaved work behind a banner.
4. **Hand it over.** `excalidraw_export` writes `<slug>.svg` next to the scene — self-contained, fonts embedded, ready for a README or a slide.

No Excalidraw+ account is involved at any point. If you have one, see [Excalidraw+ (optional)](#excalidraw-optional).

## Where your drawings live

```text
<workspace>/
└── .dsh/excalidraw/
    ├── index.json                   # revision + scene list + focus pointer
    ├── architecture.excalidraw      # the scene document (Excalidraw JSON)
    ├── architecture.meta.json       # slug, name, source, tool, updatedAt
    └── architecture.svg             # only after an export
```

- **The file is the source of truth.** The toolbar saves to it, the agent reads it, git diffs it. A legacy `<slug>.excalidraw.json` is still read and served, never rewritten.
- **Writes are atomic** (`write` → `rename`), and `index.json` read-modify-write runs under a cross-process lock, so two hosts never lose entries or reuse a revision.
- **`revision` is monotonic.** The client polls a ~200-byte `/rev` endpoint while the tab is visible, so external changes appear in about a second.
- **Deleting a scene** removes the document, its meta sidecar and any exported SVG together.
- Scenes are ignored by `.gitignore` in this repo on purpose — they are per-workspace state, not plugin source.

## How it works

```mermaid
flowchart LR
  subgraph UI["DSH web UI"]
    direction TB
    ED["Excalidraw editor<br/>right sidebar tab"]
    VIEW["Excalidraw view<br/>conversation.view · SVG"]
  end
  subgraph HOST["DSH host · cordis plugin"]
    direction TB
    API["/excalidraw/api/*"]
    STORE["Scene store<br/>atomic · revision · fs.watch"]
    TOOLS["Agent tools<br/>import · refresh · open · export"]
  end
  DISK[("<workspace>/.dsh/excalidraw/<br/>slug.excalidraw + index.json")]
  MCP["Excalidraw+ MCP"]
  OTHER["git · editors · other agents"]

  ED -- "autosave / revision poll" --> API
  VIEW -- "revision poll" --> API
  API <--> STORE
  STORE <--> DISK
  TOOLS <--> STORE
  TOOLS -. "refresh only" .-> MCP
  OTHER --> DISK
```

**Host half** (`index.js` + `lib/`) — a cordis plugin that registers the HTTP routes, the five model tools and a per-workspace scene store. The store owns the index, the monotonic revision, atomic writes, a cross-process lock and an `fs.watch` that adopts external edits (degrading to a low-frequency poll when watching is unavailable).

**Client half** (`client.js`, built from `src/`) — one module-loader bundle that mounts the right-sidebar editor tab (`ctx.betterSidebar.registerTab` and the native `sidebar.right.pane.tab` slot) and the `conversation.view` SVG view. Excalidraw itself is materialised on the first tab render, so a page that never opens the editor pays nothing. The editor's own **canvas background** row (`画布背景` in the hamburger menu) carries preset swatches — `follow theme` plus four light and four dark colours, white and black included — instead of Excalidraw's five theme-inverted picks, so a dark app theme no longer forces every diagram onto a dark canvas. The choice is remembered per device and saved with the scene, and the read-only view paints the same colour.

**Renderer** (`src/renderer.mjs`) — a pure, deterministic scene→SVG function shared by the view, the file viewer, the export tool and the fidelity tests. Its output is measured against Excalidraw's own exports; see [`docs/FIDELITY.md`](docs/FIDELITY.md).

## Agent tools

| Tool | Arguments | What it does |
| --- | --- | --- |
| `excalidraw_import` | `{ path?, scene?, name?, slug? }` | Store a scene that already exists locally — a `.excalidraw`/`.json` file **inside the workspace**, or an inline Excalidraw JSON document. **No Excalidraw+ account needed.** |
| `excalidraw_refresh` | `{ sceneId?, name?, slug? }` | Pull a scene from the Excalidraw+ MCP server into the workspace store. |
| `excalidraw_open` | `{ slug? }` | Ask the UI to open or focus a stored scene. |
| `excalidraw_export` | `{ slug?, format? }` | Write `<scenesDir>/<slug>.svg` next to the scene. |
| `excalidraw_current` | `{ slug? }` | Read the scene the editor tab is showing **right now** (the tab reports its selection to `/excalidraw/api/active`), with element counts, kinds and a compact element summary. `active: false` means no tab has reported and the newest scene was used. |

Each returns a canonical result object (`ok`, `slug`, `file`, plus tool-specific fields such as `elements`, `revision`, `active` or `kinds`) with a short text projection, so an agent can chain steps without reading the file back.

## HTTP API

Every route is behind DSH's host browser gate (`ctx.connection.requestRejection`) and defaults to the calling session's workspace.

| Route | Method | Purpose |
| --- | --- | --- |
| `/excalidraw/api/health` | GET | Revision, scene count, MCP status |
| `/excalidraw/api/scenes` | GET | Scene list |
| `/excalidraw/api/scene` | GET | One scene document (ETag + 304) |
| `/excalidraw/api/save` | POST | The editor's autosave (`{ session, slug, scene }`) |
| `/excalidraw/api/delete` | POST | Delete a scene: document, meta sidecar, exported SVG, index entry |
| `/excalidraw/api/active` | POST / GET | Report or read the scene the editor tab is showing (`{ session, slug, name? }`) |
| `/excalidraw/api/rev` | GET | Cheap revision poll (`pollMs` included) |
| `/excalidraw/api/focus` | GET | Newest auto-open pointer |
| `/excalidraw/api/refresh` | POST | Pull from Excalidraw+ |
| `/excalidraw/api/diagnostic` | POST | One line of browser-side truth into `<scenesDir>/client-diagnostic.log` |
| `/excalidraw/editor-assets/` | GET | Excalidraw's own fonts and stylesheet |
| `/excalidraw/fonts/`, `/excalidraw/fonts-extra/` | GET | SVG-view fonts, and `extraFontsDir` when configured |

## Configuration

Settings → Plugins → **Excalidraw Scenes** → settings, or the `excalidraw` row in your profile's `cordis.patch.yml`:

| Key | Default | Meaning |
| --- | --- | --- |
| `mcpUrl` | `https://api.excalidraw.com/api/v1/mcp` | Excalidraw+ MCP endpoint (HTTP only) |
| `mcpToken` | `''` | Bearer token; falls back to `EXCALIDRAW_MCP_TOKEN`, then the profile's own Excalidraw MCP row |
| `scenesDir` | `.dsh/excalidraw` | Scene directory, relative to the session workspace |
| `pollIntervalMs` | `1500` | Client revision-poll interval (clamped 500–10000) |
| `autoOpen` | `true` | Let a refresh/import ask the UI to open the scene |
| `maxSceneBytes` | `4194304` | Refuse larger scene documents (minimum 1024) |
| `extraFontsDir` | `''` | Directory of user-supplied fonts for the SVG view and export |

## Excalidraw+ (optional)

Only `excalidraw_refresh` talks to the Excalidraw+ MCP server. Credentials are resolved in this order:

1. the `mcpToken` config key;
2. the `EXCALIDRAW_MCP_TOKEN` environment variable;
3. the `Authorization: Bearer …` header your profile already keeps for the `excalidraw` MCP server.

```sh
export EXCALIDRAW_MCP_TOKEN=...        # easiest for a shell session
dsh web
```

Then ask:

> "Refresh this scene into Excalidraw: https://app.excalidraw.com/s/.../<sceneId>"

The scene lands in `<workspace>/.dsh/excalidraw/<slug>.excalidraw` and the tab opens if `autoOpen` is on. Without a token, everything else still works — use `excalidraw_import` instead.

## Export

- **From the agent:** `excalidraw_export` writes `<slug>.svg` next to the scene, with the fonts the scene uses embedded plus a licence notice.
- **From the tab:** the toolbar's **SVG** button downloads the same self-contained SVG; **PNG** rasterises in the browser at up to 2×, capped at 2048 px on the long edge.
- The read-only view also exposes SVG/PNG export for scenes opened from the conversation.

## Development

```sh
npm install
npm run build     # fonts data → editor assets → client.js
npm test          # zero-dependency suite: fonts check + node --test
npm run render -- test/fixtures/app-scene.json /tmp/scene.svg
```

| Path | What lives there |
| --- | --- |
| `index.js`, `lib/` | Host half: routes, tools, store, MCP, token resolution, fonts |
| `src/client.mjs` | Read-only `conversation.view` and better-sidebar integration |
| `src/editor/` | The right-sidebar editor tab and its styles |
| `src/renderer.mjs` | Deterministic scene → SVG renderer |
| `src/fonts-data.mjs` | Generated font table (checked by `npm test`) |
| `client.js` | **Generated** bundle — never edit by hand; run `npm run build` |
| `scripts/` | Build, font generation, editor-asset copy, CLI renderer |
| `test/` | `node --test` suite with fixtures and stubs |
| `docs/` | Contract, design, fidelity measurements, implementation notes |

The tests are deliberately boring to run: no network, no `~/.dsh`, no user font directory. On Windows, a handful of tests assert POSIX paths or rename over an open file and fail for environmental reasons; on Linux/macOS the suite is green.

## Known limits

- The right sidebar has no surface without a session; the hero screen shows nothing.
- Sidebar layout is per-session `localStorage`, not synced across devices.
- Excalifont — Excalidraw's default hand-drawn font — is not redistributable. Excalidraw's own stack falls back, and the fonts it does ship (Virgil, Comic Shanns, Lilita One, Xiaolai, …) are served from the package. Point `extraFontsDir` at your own copy if you need Excalifont.
- The editor adds ~4.8 MiB to the client bundle. It is parsed at page load and initialised on the first tab render; nothing is mounted until you open the tab.
- Mermaid-to-Excalidraw is not bundled, so that one Excalidraw dialog is unavailable.
- Image elements render as placeholders in the SVG view; the editor displays them normally.

## Troubleshooting

**No sidebar tab.** The full editor tab comes from `dsh-better-sidebar`. Without it, use the **Excalidraw** view beside Chat/Trajectory — same store, same scenes. Restart DSH after installing either.

**The view says "No scene yet".** Ask the agent to import or refresh a scene, or create one from the tab's scene switcher. `GET /excalidraw/api/health` reports the scene directory, revision and whether a token is configured.

**Edits are not showing up elsewhere.** Check `pollIntervalMs` and whether the tab is visible — the client only polls while mounted. If the file was replaced outside the plugin, the canvas offers to load it.

**Where is the token read from?** Config → `EXCALIDRAW_MCP_TOKEN` → the profile's `excalidraw` MCP row, in that order. Nothing else is consulted.

**Windows test failures.** Expected: the suite asserts POSIX paths and atomic rename semantics. They fail on the unmodified package too; the product paths are covered by the same tests on Linux/macOS.

## Documentation

| Document | Contents |
| --- | --- |
| [`docs/CONTRACT.md`](docs/CONTRACT.md) | The normative wire contract shared by both halves |
| [`docs/DESIGN.md`](docs/DESIGN.md) | Why the plugin is shaped this way |
| [`docs/FIDELITY.md`](docs/FIDELITY.md) | Renderer measurements against Excalidraw's own exports |
| [`docs/HOST-NOTES.md`](docs/HOST-NOTES.md), [`docs/CLIENT-NOTES.md`](docs/CLIENT-NOTES.md), [`docs/RENDERER-NOTES.md`](docs/RENDERER-NOTES.md) | Per-half implementation notes |
| [`docs/PUBLISHING.md`](docs/PUBLISHING.md) | Packaging, npm publishing, community catalog |
| [`TUTORIAL.md`](TUTORIAL.md) | A step-by-step walkthrough, from a scene to a live sidebar |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | Ground rules, setup and the PR checklist |

## License

[MIT](LICENSE). Excalidraw is MIT as well; the bundled fonts keep their own licences — see [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md), [`fonts/`](fonts/) and [`assets/excalidraw/fonts/`](assets/excalidraw/fonts/).

<p align="center">
  <sub>Built for <a href="https://github.com/deepseek-ai">DeepSeek Harness</a> · Draw something and ask about it.</sub>
</p>
