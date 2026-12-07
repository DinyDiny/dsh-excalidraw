# Notes for agents working on this plugin

- The repository holds one DSH bundle: host half in `index.js` + `lib/`, client
  half in `src/client.mjs` + `src/editor/plugin.mjs` (+ `src/renderer.mjs`,
  `src/fonts-data.mjs`) bundled into `client.js` by `scripts/build-client.mjs`.
- **Never edit `client.js` by hand.** Edit the sources, then
  `node scripts/build-client.mjs`; the build fails if module syntax survives.
- `src/fonts-data.mjs` is generated from `fonts/MANIFEST.json` by
  `node scripts/gen-fonts-data.mjs`; run `--check` in tests. Font binaries are
  base64 chunks (`fonts/*.b64`), decoded by `lib/fonts.js` with a sha256 check.
- The contract is `docs/CONTRACT.md`; fidelity measurements are in
  `docs/FIDELITY.md`; per-half implementation notes are the three `*-NOTES.md`.
- Tests: `npm test` (`gen-fonts-data --check` + `node --test --test-force-exit test/`);
  it does not rebuild, so a stale `client.js` fails. Use `npm run build` after
  editing sources. The suite is zero-dependency and must not touch the network,
  `~/.dsh`, or the user's font directory. It is green on Windows, so a failure is
  a failure — no platform exemptions.
- **Releases**: `node scripts/release.mjs <patch|minor|major|x.y.z>` builds, runs
  the tests, bumps, publishes `dsh-excalidraw-plus`, tags and opens the GitHub
  release. A stable version goes to `latest`; a `x.y.z-pre` version goes to
  `next` and never moves `latest`. Nothing publishes on `push` — do not add a
  publish hook or workflow. Policy and runbook: `docs/PUBLISHING.md` §7. A local
  agent runbook lives in `.agents/` (gitignored, not part of the package). Never
  publish the bare `dsh-excalidraw` name — it belongs to the upstream project.
- Host routes all sit behind `ctx.connection.requestRejection`; the font routes
  accept only manifest names. Client code must reach services through
  `ctx.get(...)` (a bare `ctx.service` read throws in cordis).
- **Tool schemas**: DSH 0.2.2-rc.5+ rejects any object node whose
  `additionalProperties` is missing or schema-valued ("harness.defineTool …
  must be explicitly true or false") and the throw fails the whole plugin fiber,
  so the Plugin Manager row shows 异常. Write `additionalProperties: true|false`
  on every object node, including nested maps; `test/glue.test.mjs` enforces it.
- **Module identity**: the Loader row `name` in `cordis.patch.yml` must be the
  npm package name (`dsh-excalidraw-plus`), never the repository name. DSH
  resolves that specifier from the profile and, for the client half, requires
  the manifest it lands on to carry exactly that name
  (`client-modules` `locatePkgJson`/`nearestPackage`). A mismatch silently drops
  the browser module — no sidebar tab, no conversation view, no client errors —
  while the host half keeps working. `scripts/build-client.mjs` registers the
  bundle factory under the package name (and under the row name too when the two
  ever differ).
- The client half has two surfaces: the **right-sidebar Excalidraw editor**
  (`ctx.sidebarRightTabs.register` + `sidebar.right.pane.tab`, the real
  `@excalidraw/excalidraw` component from `src/editor/`) and DSH's native
  `conversation.view` (the read-only SVG view). Both read the same scene store;
  keep the editor's autosave and the view's poll on the same revision.
- `src/editor/entry.mjs` is the only module that imports Excalidraw; it is
  esbuild-bundled and materialised on first tab render, and its stylesheet is
  inlined with the font URLs rewritten to `/excalidraw/editor-assets/`.
  `scripts/copy-editor-assets.mjs` copies those fonts into `assets/excalidraw/`.
- Keep the renderer pure and deterministic: it is used by the tab, the file
  viewer, the host export tool, and the fidelity comparison.
