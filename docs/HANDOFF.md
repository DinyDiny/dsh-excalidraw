# Handoff — dsh-excalidraw

Internal maintainer notes. As of **2026-12-14 21:50 (+08)**. Read this first in a
new session; `AGENTS.md` still owns the code rules, `docs/PUBLISHING.md` the
distribution contract.

## Where things stand

| Item | State |
| --- | --- |
| Repo | [DinyDiny/dsh-excalidraw](https://github.com/DinyDiny/dsh-excalidraw), public, `main` clean |
| npm | `dsh-excalidraw-plus@0.4.1` is `latest`; bundle id `dsh-excalidraw-plus` |
| GitHub release | [v0.4.1](https://github.com/DinyDiny/dsh-excalidraw/releases/tag/v0.4.1) |
| Community catalog | PR [#21457](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/21457) — **MERGED 2026-12-07T19:42Z**; the site shows it |
| Market index (`dsh-plugin-catalog`) | **lags npm by design**: the npm catalog is republished only by the nightly `build-site.yml` (cron `23 2 * * *` UTC = **10:23 +08**), and only the nightly re-probes npm metadata. Push builds deploy the site from cached probe data. The 2026-12-14 index still read `0.3.1` until the next nightly rebuild. Nothing to do on our side — verify after ~10:30 +08. |
| Release policy | documented: `docs/PUBLISHING.md` §7 + the local skill (stable → `latest`, `x.y.z-pre` → `next`) |
| Release script | `scripts/release.mjs`, `npm run release -- <patch\|minor\|major\|x.y.z>` |
| npm auth | publish token in `%USERPROFILE%\.npmrc`; **90 days from 2026-12-07**, rotate before ~2027-03-07 |

### The catalog gate (done)

The Submission gate cleared, PR #21457 **merged 2026-12-07T19:42:23Z**. The site
and README regenerate on their own. The market index verifies with
`https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json` (search
`dsh-excalidraw-plus`) and the page
`https://awesome-dsh-plugin.com/p/DinyDiny/dsh-excalidraw/`.
**It only advances at the nightly catalog build** (`23 2 * * *` UTC), so a new
npm version is not visible in Discover until the morning after it is published.

## What changed recently (and why)

- The package is **`dsh-excalidraw-plus`**, not `dsh-excalidraw`: the bare name on
  npm belongs to the upstream project (`tokenaissance/dsh-excalidraw@0.1.1`).
  Never publish the bare name.
- **0.2.1 shipped a broken client bundle id** (`dsh-excalidraw-plus` instead of
  the Loader row `dsh-excalidraw`). 0.2.2 fixes it by reading
  `cordis.patch.yml` in `scripts/build-client.mjs`. Deliberately **not**
  deprecated: 0.2.1 was `latest` for ~3 h and nothing installed from it.
- 0.2.2 adds **`excalidraw_current`** + `POST/GET /excalidraw/api/active`: the
  editor tab reports the scene it is showing, so the model stops guessing from
  file timestamps. A system-prompt section (`dsh-excalidraw:canvas`, order 90)
  points at it.
- Release-script fixes found during 0.2.2:
  - Windows `spawnSync('npm.cmd', …, { shell: false })` throws `EINVAL`; the
    script uses `npm_execpath` + `process.execPath`.
  - npm exposes a new version asynchronously (version/tarball `404` for ~5–10
    minutes after a successful publish). The script now polls and only warns;
    it no longer aborts a completed publish.
- **0.4.1 (released 2026-12-14):** docs repair. A Windows PowerShell 5.1
  `Get-Content`/`Set-Content -Encoding utf8` round-trip decoded the UTF-8 files
  as ANSI, so `README.md`, `docs/CONTRACT.md` and one `lib/config.js` comment
  shipped as mojibake in 0.4.0 (GitHub showed `绠€浣撲腑鏂` for 简体中文). Restored
  from the last clean commit, re-applied with a UTF-8-safe editor; the published
  0.4.1 tarball was downloaded and scanned: 0 mojibake. **Never edit non-ASCII
  files with PowerShell 5.1 `Get-Content`/`Set-Content`.**
- **0.4.0 (released 2026-12-14):** the system-prompt section is no longer forced.
  The editor toolbar carries a **DSH readable** switch (`GET/POST
  /excalidraw/api/prompt`) that registers and unregisters the
  `dsh-excalidraw:canvas` section live; **it is off by default**
  (`promptSection: false`), so an install injects nothing until the user opts in.
  The choice persists in the row's config through `configEditor.edit`, which
  restarts the row and re-reads the value; a host without `configEditor` keeps the
  runtime value only. `CONTRACT.md` §1/§3 and both READMEs document it. The
  package `engines.dsh` now allows `0.3.0` (`<0.4.0`): the editor was verified on
  DSH `0.3.0-rc.1` (243-row profile), where the client half and the tab mount
  normally.
- **0.3.1 (released 2026-12-07 late):** the canvas is drawn in **literal
  colours**. Excalidraw's dark theme applies
  `filter: invert(93%) hue-rotate(180deg)` to every canvas and stores colours
  pre-inverted, so a stored white background rendered black and a black one
  near-white: every background swatch produced the opposite of what it showed.
  The editor now disables that inversion for its canvas (and for the element
  colour swatches, so they keep matching), leaving the rest of the dark theme
  intact. A diagram has one appearance — the one the SVG export and the
  read-only view show.
- **0.3.0 (released 2026-12-07 late):**
  - **The client half never loaded on DSH 0.2.2-rc.5** — no right-sidebar tab even
    with an active host fiber. Two independent causes, both fixed:
    - `cordis.patch.yml` named the Loader row `dsh-excalidraw` (the repository
      name) while the package manifest is `dsh-excalidraw-plus`. DSH resolves the
      row from the profile and `client-modules` then requires the manifest it
      lands on to carry that exact name (`locatePkgJson`/`nearestPackage`); the
      mismatch yields **no browser module at all** — silently, with no client
      error. The row now names the npm package.
    - The bundle registered one module id (`dsh-excalidraw`). rc.5 identifies a
      browser module by **package manifest name** and reports any other id as
      "loaded without registering". `scripts/build-client.mjs` registers one
      memoized factory under the package name (plus the row name when different).
    - Diagnosis recipe: `client-diagnostic.log` has no entry for the day, the
      `sidebar.right.pane.tab` slot keyDomain still says "none are taken yet",
      and `require.resolve('<row name>/package.json')` from the profile returns a
      manifest whose `name` differs from the row name.
  - **Canvas background presets**, inside Excalidraw's own main menu: the editor
    renders the menu through its tunnel and replaces the built-in
    canvas-background row (five light picks pushed through
    `filter: var(--theme-filter)`, so a dark theme showed five dark squares) with
    swatches that always show the real colour — `follow theme` plus four light
    (white, paper, mist, sage) and four dark (black, ink, slate, navy). The
    choice is stored per device (`dsh.excalidraw.editor-background`), saved with
    the scene through `appState.viewBackgroundColor`, and the read-only view
    paints the scene's own colour (`renderScene({ background: '#hex' })`).
    A `link:` install needs `node_modules/dsh-excalidraw-plus` in the profile; a
    normal `dsh plugin add dsh-excalidraw-plus` already creates it.
- **0.2.3 (released 2026-12-07):**
  - **DSH 0.2.2-rc.5 compatibility fix.** On that host 0.2.2 could not activate:
    the Plugin Manager row showed 异常, and the fiber diagnostic was
    `unsupported JSON schema: schema.properties.kinds.additionalProperties must be
    explicitly true or false`. DSH now rejects a tool schema whose object node has
    a missing or schema-valued `additionalProperties`, and the throw fails the
    whole fiber (no routes, no tools, no tab). `kinds` in `CURRENT_OUTPUT` was
    `additionalProperties: { type: 'number' }`; it is now `true`. A regression
    test walks every tool schema. A failed fiber never retries by itself — toggle
    the entry off/on in the Plugin Manager (or restart DSH) after fixing one.
  - Release **policy is written down** (`docs/PUBLISHING.md` §7, local skill): a
    version ships a finished, verified change set — not every push. There is no
    CI and no publish hook; nothing reaches npm except a person running the script.
  - The script now **runs `npm test` by default** (`--no-tests` to skip) and
    supports a **pre-release channel**: `x.y.z-pre` versions publish to `next`,
    stable ones to `latest`. It refuses the two dangerous combinations (a stable
    version on a non-`latest` tag, a pre-release on `latest`).
  - `.agents/` is **gitignored and untracked** (machine-local agent runbooks).
    The tracked policy text lives in `docs/PUBLISHING.md`.
  - Real Windows bug fixed: `storeLabel()` in `lib/routes.js` compared paths with
    `'/'`, so `/excalidraw/api/health` reported the absolute scene path instead
    of `.dsh/excalidraw` on Windows.
  - Test suite is now **green and terminating on Windows**: `--test-force-exit` in
    `npm test`, portable path assertions (`session`, `token`), and a bounded
    `rename` retry in the store race test (Windows refuses a replace while a
    reader holds the file — a real external writer retries too).

## Environment gotchas (Windows)

- **Never edit non-ASCII files with PowerShell 5.1 `Get-Content`/`Set-Content`**:
  it reads UTF-8 as the ANSI code page and writes mojibake back (this shipped in
  0.4.0 and needed 0.4.1). Use the file-edit tool, which is UTF-8 safe.
- **`npm publish` can report failure after succeeding.** During the 0.4.1 release
  the script stopped with `npm publish failed` but 0.4.1 was published and
  `latest`. Before retrying, check `npm view <pkg> versions` / `dist-tags`; if it
  is there, finish the remaining steps by hand (push main, tag, `gh release
  create`) instead of re-publishing.
- **A profile can silently run the published package instead of this checkout.**
  A `dsh plugin add dsh-excalidraw-plus` (or any profile install) writes
  `"dsh-excalidraw-plus": "0.3.1"` and a real copy under
  `<profile>/node_modules/`; the old `dsh-excalidraw` `link:` becomes dead weight
  and every local edit stops reaching the running app (the editor keeps rendering
  an old bundle, and host-side changes never apply). Check with
  `require.resolve('dsh-excalidraw-plus/package.json', { paths: [<profile>] })` —
  it must point at this directory. To restore the dev link: set the dependency to
  `link:C:/YJJ/2-Projects/dsh-excalidraw` and replace the copy with a symlink
  (`package.json.bak-excalidraw-link` in the profile is the previous file).

- `npm test` uses `--test-force-exit`, so it terminates; the summary is printed
  normally. Run the same flag for a single file (`node --test --test-force-exit
  test/client.test.mjs`).
- **The suite is green on Windows.** A failure is a real failure — there is no
  platform exemption list any more (the old POSIX-path failures and the
  `store` rename race were fixed 2026-12-07).
- **Never create a git worktree with a junction to `node_modules`**: removing the
  worktree deleted the target directory once. If dependencies are lost:
  `npm install --legacy-peer-deps --no-save --no-audit --no-fund` (`npm ci` hits
  an arborist bug: `Cannot read properties of null (reading 'children')`).
- esbuild's postinstall can be blocked by npm's allow-scripts policy; confirm
  `node_modules/@esbuild/win32-x64/esbuild.exe` exists (`npm run build` fails
  loudly if not).
- GitHub connections are reset intermittently; the release script retries pushes
  four times with backoff.

## Next actions

1. **~22:00 +08 today** — check PR #21457. If the gate is still red, inspect the
   Submission gate check-run summary; do not resubmit.
2. After merge — verify the index entry (see commands below), then nothing else
   is required for future versions.
3. ~~`npm deprecate dsh-excalidraw-plus@0.2.1`~~ — **skipped on purpose**: 0.2.1
   was `latest` for only ~3 h and nothing was installed from it, so a deprecation
   banner would reach nobody. Do not resurrect this unless a user reports 0.2.1.
4. Security cleanup — **done 2026-12-07**: the old token (`npm_NOe…`) was revoked
   on npmjs.com and `%USERPROFILE%\.npmrc.bak-20261207` was deleted. The current
   token is a different value (`npm whoami` → `dinydiny`).
5. Rotate the current publish token before it expires (~2027-03-07): create a new
   granular token with **publish + bypass 2FA**, replace the
   `//registry.npmjs.org/:_authToken=` line in `%USERPROFILE%\.npmrc`, run
   `npm whoami` (must print `dinydiny`).

## Quick commands

```sh
# state
git status --short && git log --oneline -3
npm view dsh-excalidraw-plus dist-tags --json
gh pr checks 21457 -R awesome-dsh-plugin/awesome-dsh-plugin

# verify the market index (after the PR merges)
curl -s https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json | grep -c 'dsh-excalidraw-plus'

# release a new version (clean tree on main first; policy in PUBLISHING.md §7)
npm run release -- patch --dry-run
npm run release -- patch

# pre-release: goes to the npm tag `next`, never moves `latest`
npm run release -- 0.3.0-beta.1
npm dist-tag add dsh-excalidraw-plus@0.3.0-beta.1 latest   # promote by hand

# one test file, terminating on Windows
node --test --test-force-exit test/client.test.mjs
```

## Files a new session should read

- `AGENTS.md` — code rules (client bundle is generated, renderer stays pure).
- `docs/PUBLISHING.md` — npm/catalog/index rules, the one-day gate, §7 release policy.
- `.agents/skills/release-dsh-excalidraw/SKILL.md` — the release runbook. **Local
  only**: `.agents/` is gitignored and untracked, so a fresh clone will not have
  it; `docs/PUBLISHING.md` carries the same policy for the repository.
- This file — current state and open items.

## Security

The repository contains **no credentials**. The publish token lives only in
`%USERPROFILE%\.npmrc`; never put it in the repo, a commit, or a chat message.
