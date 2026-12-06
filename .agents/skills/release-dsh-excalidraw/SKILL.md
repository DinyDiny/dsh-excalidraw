---
name: release-dsh-excalidraw
description: Use when the user asks to release, publish, ship, or bump a version of the dsh-excalidraw project (发布 / 发版 / 上线 / 发布新版本 / release / publish). Runs the repo's deterministic release script end to end — build, version bump, npm publish as dsh-excalidraw-plus, tag, GitHub release — then verifies the registry tarball and explains the already-listed community catalog.
---

# Releasing dsh-excalidraw-plus

One command ships a release. Do not hand-run the individual steps unless the
script fails and the failure section below says so.

```sh
node scripts/release.mjs patch          # 0.2.1 -> 0.2.2 (default)
node scripts/release.mjs minor          # 0.2.1 -> 0.3.0
node scripts/release.mjs 1.0.0          # explicit version
node scripts/release.mjs patch --dry-run
```

| Flag | Effect |
| --- | --- |
| `--dry-run` | Preflight + print the plan, change nothing |
| `--tests` | Run `npm test` before publishing (skip on Windows: the client bundle test can hang) |
| `--otp=123456` | One-time password for accounts with an authenticator app |
| `--skip-publish` | Build + bump + commit only |
| `--no-release` | Skip the GitHub release |
| `--notes-file <path>` | Bilingual release notes instead of `--generate-notes` |

## Before running

1. **Clean tree on `main`.** The script refuses otherwise; commit or stash first.
2. **Build output committed.** It runs `npm run build`, then fails if the build
   changed tracked files — commit the regenerated `client.js` / assets and retry.
3. **npm auth.** `npm whoami` must answer. The account uses a **security key**,
   so the CLI cannot answer the 2FA prompt from a non-interactive shell: keep a
   granular access token with **bypass 2FA** and publish rights in `~/.npmrc`,
   or run the publish in an interactive terminal. Never put a token in the repo,
   a commit, or a chat message.
4. **gh auth.** `gh auth status` must be green for the GitHub release step.

## What the script does

1. Preflight: branch `main`, clean tree, tag not already used, npm/gh status.
2. Build: `npm run build` (fonts data → editor assets → `client.js`).
3. Bump `package.json` + `package-lock.json`, commit `chore(release): vX.Y.Z`.
4. `npm publish --access public --ignore-scripts` (the 15.1 MB package).
5. `npm view` the new version, then poll the tarball URL until the registry
   serves it (npm processes new packages asynchronously; up to 10 minutes).
6. Create annotated tag `vX.Y.Z`, push `main` and the tag with retries.
7. `gh release create vX.Y.Z`.

## The community catalog

- `DinyDiny/dsh-excalidraw` is **already listed** in awesome-dsh-plugin
  (`data/plugins/DinyDiny__dsh-excalidraw.yml`, PR #21457). Version bumps need
  **no new PR**.
- The market index is rebuilt from npm and only includes entries with an npm
  package, an exact version and a publish time — after publishing, the next
  catalog build picks the new version up automatically.
- Only if that entry disappears: re-add the YAML (`category: ui`, single-line
  `description.en`, optional `description.zh`, no SVG icon) and open one PR.
- First listing only: the repository must be **at least one day old**. The gate
  re-runs by itself and clears after ~24h; do not resubmit or reopen the PR.

## Verify after it finishes

```sh
npm view dsh-excalidraw-plus version
curl -sI https://registry.npmjs.org/dsh-excalidraw-plus/-/dsh-excalidraw-plus-<version>.tgz
gh release view v<version>
dsh plugin --profile <fresh> add dsh-excalidraw-plus
```

Then open the sidebar tab, draw, and check `GET /excalidraw/api/health`.

## Failure recovery

| Symptom | Meaning | Fix |
| --- | --- | --- |
| `EOTP` / `403 ... two-factor authentication` | The CLI cannot do the security-key handshake headlessly | Add a bypass-2FA publish token to `~/.npmrc`, or run `npm publish --access public --ignore-scripts` in a real terminal |
| `E409` version exists | The version was already published | Bump to the next version; do not force-unpublish unless the tarball is genuinely broken |
| Tarball `404` for minutes | npm is still processing the new package | Wait and re-check; the script warns but continues |
| `git push` connection reset | Common on flaky links | The script retries 4× with backoff; otherwise push `main` and the tag manually |
| Commit/tag pushed but publish failed | Partial release | Fix auth, then `npm publish --access public --ignore-scripts` from the tagged commit |

## Hard rules

- **Never hand-edit `client.js`** — edit `src/`, then `npm run build`.
- **Never publish `dsh-excalidraw`**: that name belongs to the upstream
  project. This package is always `dsh-excalidraw-plus`.
- **No credentials in the repository.** Tokens live in `~/.npmrc` only.
- See `docs/PUBLISHING.md` for the packaging, npm and catalog contract.
