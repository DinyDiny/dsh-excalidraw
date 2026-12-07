# Publishing dsh-excalidraw-plus

DSH has no private app store: a plugin "is listed" when it **installs with
`dsh plugin add`** and appears in the community catalog.

| Surface | What it needs |
| --- | --- |
| DSH Plugin Manager (**Settings → Plugins → Add plugin**) | a package name (npm), a Git URL, or a local directory |
| **Plugins → Discover** / dsh-market / `plugin_market` | an entry in the curated catalog **and** a published npm version (see §5) |
| npm | [`dsh-excalidraw-plus`](https://www.npmjs.com/package/dsh-excalidraw-plus) |

The npm name is `dsh-excalidraw-plus`. The bare `dsh-excalidraw` on npm is the
upstream project this one grew out of (v0.1.1, a different repository); do not
publish over it and do not point users at it.

This package already carries what the Plugin Manager reads before activating a
plugin: `dsh.bundle.patch` (installable bundle), `locale/en.json` and
`locale/zh.json` (`meta.title` / `meta.description`) and an exported `./icon`
(SVG, < 1 KiB). `files` includes the patch, both locales, the icon and every
runtime file.

## 1. From a directory or a tarball (no registry)

```sh
npm pack                                  # → dsh-excalidraw-plus-0.2.1.tgz
dsh plugin --profile desktop add ./dsh-excalidraw-plus-0.2.1.tgz
# or a checkout / link:
dsh plugin --profile desktop add file:$PWD
```

`npm pack` runs `prepack` (fonts data → editor assets → `client.js`) and then
packs the `files` array: 305 files, 15.1 MB packed, 19.2 MB unpacked. Most of
that is the editor's own web fonts under `assets/excalidraw/fonts/`, which the
plugin serves itself so the editor makes no third-party request.

## 2. From GitHub

Keep `dsh.bundle` in `package.json` and `cordis.patch.yml` next to it, add the
**`dsh-plugin`** GitHub topic, and users install:

```sh
dsh plugin --profile desktop add "github:DinyDiny/dsh-excalidraw"
```

`client.js` is committed, so a Git install needs no build step.

## 3. From npm

```sh
npm login                                  # once per machine
npm publish --access public                # publishConfig.access=public
npm view dsh-excalidraw-plus version
```

If the account has 2FA, publish with `npm publish --otp=<code>` (or use an
automation token).

Users then install by name:

```sh
dsh plugin --profile desktop add dsh-excalidraw-plus
# or: Settings → Plugins → Add plugin → dsh-excalidraw-plus
```

## 4. Get listed in the community catalog

The list behind the website and [dsh-market](https://github.com/dsh-market/dsh-market)
is [awesome-dsh-plugin](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin).
Open **one PR** adding one YAML file, `data/plugins/<owner>__<repo>.yml`:

```yaml
url: https://github.com/DinyDiny/dsh-excalidraw
name: DinyDiny/dsh-excalidraw
category: ui
description:
  en: A real Excalidraw editor in DSH's right sidebar, saving scenes as workspace files so the agent reads exactly what you draw.
  zh: 在 DSH 右侧边栏里提供真正的 Excalidraw 编辑器，场景以工作区文件保存，智能体读到的就是你画的图。
```

- The filename slug is derived from `url` (`owner__repo.yml`).
- `category` must be one of the fixed values in that repo's `contributing.md`
  (`ui`, `tools`, `session`, `workflow`, `theme`, …); this plugin is `ui`.
- `description.en` is required and must be one line; `description.zh` is optional.
- `icon` is optional and **raster only** (png/jpg/webp on a GitHub host) — this
  package ships an SVG, so leave it out and the card falls back to the avatar.
- Do not edit the generated READMEs, and do not put comments in the YAML.
- The **repository must be at least one day old** before the listing gate
  passes. That check re-runs by itself (roughly 24h after the repository is
  created), so there is nothing to resubmit, push, or reopen; it is the only
  gate that needs time.

CI checks the filename, the URL shape, the category and the description; a
maintainer reads whether the description is accurate. After merge the site and
the list regenerate on their own.

## 5. The market index (what Discover actually searches)

The list is compiled into a format-1 index, published as the `dsh-plugin-catalog`
npm package and served from
`https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json`. Users add it once:

> **Plugins → Discover → Index sources** → paste the URL above

**Only entries with an npm package, an exact version and that version's publish
time are in the index.** GitHub-only entries stay in the list and on the site
(with an install command), but the index skips them: format 1 wants a commit SHA
per Git version and the catalog records none. That is why this project publishes
to npm: without a package it is listed but not searchable in Discover.

The repository ↔ package link is automatic: the published package's `repository`
field must point back at the listed repository. There is no `npm:` key to add to
the YAML (a hand-written one is rejected).

## 6. Verify before announcing

```sh
npm test                                   # zero-dependency suite, no build
dsh plugin --profile <fresh> add dsh-excalidraw-plus
```

Then in the Plugin Manager: the row shows **Excalidraw** (`Excalidraw 图` in
Chinese) with this package's description and icon, `settings` opens the cordis
config form, and the capability works: open the sidebar tab, draw, and ask the
agent about the scene. `GET /excalidraw/api/health` is the quick check.

## 7. Cutting a release (maintainers)

One command, from a clean `main`:

```sh
node scripts/release.mjs patch --dry-run   # print the plan, change nothing
node scripts/release.mjs patch             # build, test, bump, publish, tag, release
```

It builds, runs `npm test` (`--no-tests` to skip it), bumps `package.json` and
the lockfile, commits `chore(release): vX.Y.Z`, publishes to the `latest` tag,
waits for the registry tarball, tags `vX.Y.Z`, pushes `main` and the tag, and
opens the GitHub release.

**A release is a decision, not a side effect of pushing.** There is no CI and no
publish hook in `package.json`: only a person running this script reaches the
registry, so nothing can ship because a commit landed. Release a finished group
of user-visible changes, after `npm test` is green and the bundle was installed
in a real profile and exercised — not every commit, not a docs-only change, not
half-done work.

| Bump | Meaning |
| --- | --- |
| `patch` | a bug fix: no new surface, no stored-format change |
| `minor` | backwards-compatible feature (route, tool, config key) |
| `major` | contract break: scene format, tool names, route shapes |

For a build that is not ready for everyone, publish a pre-release and leave
`latest` — what a bare `dsh plugin add dsh-excalidraw-plus` resolves — untouched:

```sh
node scripts/release.mjs 0.4.0-beta.1                      # npm tag: next
npm dist-tag add dsh-excalidraw-plus@0.4.0-beta.1 latest   # promote when stable
```

The script refuses a stable version on a non-`latest` tag and a pre-release on
`latest`, so those two cannot be shipped by accident. To hand someone a build
without publishing at all: `npm pack` and
`dsh plugin add ./dsh-excalidraw-plus-<version>.tgz`.

