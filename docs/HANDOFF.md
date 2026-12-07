# Handoff — dsh-excalidraw

Internal maintainer notes. As of **2026-12-07 10:20 (+08)**. Read this first in a
new session; `AGENTS.md` still owns the code rules, `docs/PUBLISHING.md` the
distribution contract.

## Where things stand

| Item | State |
| --- | --- |
| Repo | [DinyDiny/dsh-excalidraw](https://github.com/DinyDiny/dsh-excalidraw), public, `main` clean at `24afca1` |
| npm | `dsh-excalidraw-plus@0.2.2` is `latest`; tarball verified; bundle id `dsh-excalidraw` |
| GitHub release | [v0.2.2](https://github.com/DinyDiny/dsh-excalidraw/releases/tag/v0.2.2) |
| Community catalog | PR [#21457](https://github.com/awesome-dsh-plugin/awesome-dsh-plugin/pull/21457) — **OPEN, UNSTABLE only because of the repository-age gate** |
| Release skill | `.agents/skills/release-dsh-excalidraw/SKILL.md` (project root, auto-discovered) |
| Release script | `scripts/release.mjs`, `npm run release -- <patch\|minor\|major\|x.y.z>` |
| npm auth | publish token in `%USERPROFILE%\.npmrc`; **90 days from 2026-12-07**, rotate before ~2027-03-07 |

### The catalog gate

The Submission gate reports `repository is N days old (needs 1)`. The repository
was created `2026-12-06T14:00:40Z` (`22:00:40 +08`), so the gate clears at
`2026-12-07T14:00:40Z` (`22:00 +08`) and **re-runs by itself**. Do not reopen the
PR, push to it, or resubmit. `check` already passed (31m29s).

After it merges: the site and README regenerate, then the market index picks up
the npm version on its next build. Verify with
`https://cdn.jsdelivr.net/npm/dsh-plugin-catalog/index.json` (search
`dsh-excalidraw-plus`) and the page
`https://awesome-dsh-plugin.com/p/DinyDiny/dsh-excalidraw/`.

## What changed recently (and why)

- The package is **`dsh-excalidraw-plus`**, not `dsh-excalidraw`: the bare name on
  npm belongs to the upstream project (`tokenaissance/dsh-excalidraw@0.1.1`).
  Never publish the bare name.
- **0.2.1 shipped a broken client bundle id** (`dsh-excalidraw-plus` instead of
  the Loader row `dsh-excalidraw`). 0.2.2 fixes it by reading
  `cordis.patch.yml` in `scripts/build-client.mjs`. Consider
  `npm deprecate dsh-excalidraw-plus@0.2.1 "use 0.2.2"`.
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

## Environment gotchas (Windows)

- `npm test` finishes but the process does not exit (open handles). Use
  `node --test --test-force-exit test/…` to get the summary.
- Four tests fail on Windows because they assert POSIX paths
  (`glue` health, `glue` bare-request, `session` sceneRootOf, `store`
  fingerprint). They fail identically on a clean HEAD checkout; not regressions.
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
3. Optional — `npm deprecate dsh-excalidraw-plus@0.2.1 "superseded by 0.2.2: the
   client bundle id was wrong"`.
4. Security cleanup — the old token (`npm_NOe…`, used for 0.2.1/0.2.2) was pasted
   into a chat and should be deleted at
   <https://www.npmjs.com/settings/~/tokens>. The backup `.npmrc.bak-20261207`
   still contains it; delete that file after revoking.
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

# release a new version (clean tree on main first)
npm run release -- patch --dry-run
npm run release -- patch

# tests that terminate on Windows
node --test --test-force-exit test/client.test.mjs
```

## Files a new session should read

- `AGENTS.md` — code rules (client bundle is generated, renderer stays pure).
- `docs/PUBLISHING.md` — npm/catalog/index rules and the one-day gate.
- `.agents/skills/release-dsh-excalidraw/SKILL.md` — the release runbook.
- This file — current state and open items.

## Security

The repository contains **no credentials**. The publish token lives only in
`%USERPROFILE%\.npmrc`; never put it in the repo, a commit, or a chat message.
