<p align="center">
  <a href="https://github.com/DinyDiny/dsh-excalidraw">
    <img src="docs/assets/banner.svg" alt="dsh-excalidraw — a real Excalidraw editor inside DSH's right sidebar" width="100%">
  </a>
</p>

<p align="center">
  <a href="LICENSE"><img alt="License: MIT" src="https://img.shields.io/badge/license-MIT-4d6bfe.svg"></a>
  <img alt="Node.js ≥ 22.19" src="https://img.shields.io/badge/node-%E2%89%A522.19-4d6bfe.svg">
  <a href="https://www.npmjs.com/package/dsh-excalidraw-plus"><img alt="npm" src="https://img.shields.io/npm/v/dsh-excalidraw-plus?color=4d6bfe"></a>
</p>

<p align="center">
  <b>English</b> · <a href="README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  <b>Draw, don't describe.</b><br>
  A real Excalidraw editor in DSH's right sidebar. Every scene is a file in your workspace, so the agent reads exactly the diagram you are looking at.
</p>

---

## Quick start

```sh
dsh plugin --profile desktop add dsh-excalidraw-plus
```

Restart DSH when the CLI asks, open the right sidebar → **Excalidraw**, and draw.
Then ask in the chat:

> "What are the three services in this diagram, and which one talks to the queue?"

Installing from the repository instead:

```sh
dsh plugin --profile desktop add "github:DinyDiny/dsh-excalidraw"   # tip of main
dsh plugin --profile desktop add ./dsh-excalidraw                   # a local clone
```

> The npm package is **`dsh-excalidraw-plus`**: the bare `dsh-excalidraw` name
> belongs to the upstream project this plugin grew out of — see [Credits](#credits).

## What you get

- **The real editor, not a viewer.** The sidebar tab mounts `@excalidraw/excalidraw`: every tool, shape, arrow binding, text, frame, image and export option.
- **Saved scenes are tabs.** Every scene in the workspace sits in a horizontal tab strip at the top of the editor — click one to open it, `+` to create another. A fresh tab opens the newest saved scene (or the one an agent asked for), never an empty scene under another file's name.
- **Open saved files from the file tree.** On DSH 0.3+, click any `.excalidraw` file in DSH's workspace files and it opens in this editor. Edits autosave back to that same file: a clean tab adopts external changes automatically, while unsaved edits raise a reload banner instead of being overwritten.
- **Scenes are ordinary files.** `<workspace>/.dsh/excalidraw/<slug>.excalidraw` is plain Excalidraw JSON — diff it, commit it, open it in the Excalidraw app, or let the agent read it.
- **Live in both directions.** Edits autosave atomically under a monotonic revision; write the file from anywhere and the open canvas adopts it, offering to keep unsaved strokes instead of discarding them.
- **A read-only view that costs nothing.** The **Excalidraw** view next to Chat/Trajectory renders the same scenes as SVG with no editor bundle, so a stock DSH always has something to look at.
- **Five agent tools**: import, refresh from Excalidraw+, open, export, and read the scene the tab is showing.
- **Self-hosted fonts, bilingual UI** (follows DSH's language or pin 简体中文 / English), and **canvas background presets** — follow theme, four light and four dark, white and black included.
- **The prompt hint is off by default.** The **DSH readable** switch in the toolbar decides whether the plugin tells the agent about the canvas at all; until you turn it on, the plugin injects nothing into the system prompt.

## Everyday use

| You want to | Do this |
| --- | --- |
| Ask about the diagram | Just ask. The agent reads the scene the tab is showing (`excalidraw_current`), or the newest one. |
| Change the diagram | Ask for the change, or edit it in the tab — both write the same file. |
| Bring in an existing scene | `excalidraw_import` with a workspace path (`.excalidraw` / `.json`) or an inline JSON document. No account needed. |
| Open an existing file | Click the `.excalidraw` file in the Files sidebar, or use `excalidraw_open` with its stored slug. |
| Publish it | `excalidraw_export` writes `<slug>.svg` next to the scene; the tab's SVG/PNG buttons do the same. |
| Pull from Excalidraw+ | Optional: `excalidraw_refresh` with a token in `mcpToken`, `EXCALIDRAW_MCP_TOKEN`, or the profile's Excalidraw MCP row. |

## Scenes on disk

```text
<workspace>/.dsh/excalidraw/
├── index.json                 # revision, scene list, focus pointer
├── architecture.excalidraw    # the scene (Excalidraw JSON)
└── architecture.meta.json     # slug, name, source, updatedAt
```

Writes are atomic, the index is lock-protected and the revision is monotonic — that is what the tab and the view poll, so an external change shows up in about a second.

## Agent tools

| Tool | Arguments | Does |
| --- | --- | --- |
| `excalidraw_import` | `{ path?, scene?, name?, slug? }` | Store a local or inline scene. |
| `excalidraw_refresh` | `{ sceneId?, name?, slug? }` | Pull a scene from the Excalidraw+ MCP server. |
| `excalidraw_open` | `{ slug? }` | Open or focus a stored scene in the tab. |
| `excalidraw_export` | `{ slug?, format? }` | Write `<slug>.svg` next to the scene. |
| `excalidraw_current` | `{ slug? }` | Read the scene the editor is showing right now; falls back to the newest. |

## Configuration

Settings → Plugins → **Excalidraw Scenes**, or the `excalidraw` row in your profile's `cordis.patch.yml`:

| Key | Default | Meaning |
| --- | --- | --- |
| `mcpUrl` | `https://api.excalidraw.com/api/v1/mcp` | Excalidraw+ MCP endpoint |
| `mcpToken` | `''` | Bearer token; falls back to `EXCALIDRAW_MCP_TOKEN`, then the profile's Excalidraw MCP row |
| `scenesDir` | `.dsh/excalidraw` | Scene directory, relative to the workspace |
| `pollIntervalMs` | `1500` | Revision poll interval (500–10000) |
| `autoOpen` | `true` | Let refresh/import open the scene |
| `maxSceneBytes` | `4194304` | Refuse larger scene documents |
| `promptSection` | `false` | Inject the canvas hint into the agent's system prompt; the toolbar's **DSH readable** switch flips it |
| `extraFontsDir` | `''` | User fonts for the SVG view and export |

## Requirements

- **DSH** `>= 0.2.1-rc.1 < 0.4.0`. The editor tab and workspace-file opening use DSH 0.3+'s right sidebar; the SVG view works on a stock DSH (on 0.2.x use `excalidraw_open` / `excalidraw_import` for stored scenes).
- **Node.js** `>= 22.19`.
- **Excalidraw+** is optional — only `excalidraw_refresh` needs it.

## Credits

This plugin exists because of two open-source projects, and both deserve the credit:

- **[tokenaissance/dsh-excalidraw](https://github.com/tokenaissance/dsh-excalidraw)** (MIT) — the DSH plugin this one grew out of: it renders Excalidraw scenes in a sidebar tab and refreshes them from Excalidraw+ over MCP. This repository started as a fork of it, and the idea, the scene-refresh path and much of the shape are its author's work. The npm name `dsh-excalidraw` stays with the upstream project; this fork publishes as `dsh-excalidraw-plus` out of respect, not to compete for the name.
- **[Excalidraw](https://github.com/excalidraw/excalidraw)** (MIT) — the editor we embed, the `.excalidraw` format, and the fonts redistributed here. See [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md) for the font licences.

## Development

```sh
npm install
npm run build     # fonts data → editor assets → client.js
npm test          # zero-dependency suite
```

`client.js` is generated — never edit it by hand. Deeper material lives in [`docs/`](docs/): the wire [contract](docs/CONTRACT.md), the [design](docs/DESIGN.md), renderer [fidelity](docs/FIDELITY.md), per-half notes and [publishing](docs/PUBLISHING.md). [`TUTORIAL.md`](TUTORIAL.md) walks a scene end to end.

## License

[MIT](LICENSE). Excalidraw is MIT as well; the bundled fonts keep their own licences.
