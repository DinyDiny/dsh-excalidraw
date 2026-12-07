#!/usr/bin/env node
/**
 * One-command release for dsh-excalidraw-plus.
 *
 *   node scripts/release.mjs patch            # 0.2.1 -> 0.2.2
 *   node scripts/release.mjs minor            # 0.2.1 -> 0.3.0
 *   node scripts/release.mjs 1.0.0            # explicit version
 *   node scripts/release.mjs patch --dry-run  # print the plan, change nothing
 *   node scripts/release.mjs 0.3.0-beta.1     # pre-release, published to "next"
 *   node scripts/release.mjs 0.3.0-beta.2 --tag beta
 *
 * Steps: preflight -> build -> tests -> bump+commit -> npm publish -> verify
 *        registry -> tag+push -> GitHub release.
 *
 * A stable version always publishes to `latest`. A version with a pre-release
 * suffix (`-beta.1`, `-rc.2`, ...) goes to `next` unless `--tag` says otherwise,
 * so a test build never moves what `dsh plugin add` installs. Promote one
 * deliberately with `npm dist-tag add dsh-excalidraw-plus@<version> latest`.
 *
 * The npm package name is dsh-excalidraw-plus; the bare dsh-excalidraw name
 * belongs to the upstream project and must never be published from here.
 *
 * Authentication is npm's own: run npm login, or keep a publish token in
 * ~/.npmrc / NPM_TOKEN. A security-key-only 2FA account cannot answer the
 * CLI's OTP prompt from a non-interactive shell, so use a granular access
 * token with "bypass 2FA" for unattended releases, or pass --otp <code> when
 * the account uses an authenticator app.
 */
import { spawnSync } from 'node:child_process'
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const NPM = process.platform === 'win32' ? 'npm.cmd' : 'npm'
// When the script runs through `npm run`, npm points at its own CLI entry; using
// it with process.execPath avoids the Windows EINVAL from spawning a .cmd file.
const NPM_CLI = process.env.npm_execpath || ''
const GH = process.platform === 'win32' ? 'gh.exe' : 'gh'
const GIT = 'git'
const BRANCH = 'main'
const TARBALL_WAIT_MS = 10 * 60 * 1000
const TARBALL_POLL_MS = 15 * 1000

const argv = process.argv.slice(2)
const flags = new Set(argv.filter((a) => a.startsWith('--')))
/** Flags that consume the argument after them (`--tag next`). */
const VALUE_FLAGS = new Set(['--tag', '--otp', '--notes-file'])
const valueOf = (name) => {
  const eq = argv.find((a) => a.startsWith(name + '='))
  if (eq) return eq.slice(name.length + 1)
  const at = argv.indexOf(name)
  const next = at === -1 ? undefined : argv[at + 1]
  return next !== undefined && !next.startsWith('--') ? next : undefined
}
// Positional words are the bump, so a value consumed by `--tag next` must not
// be mistaken for one.
const positional = []
for (let index = 0; index < argv.length; index += 1) {
  const arg = argv[index]
  if (arg.startsWith('--')) {
    if (!arg.includes('=') && VALUE_FLAGS.has(arg) && argv[index + 1] !== undefined && !argv[index + 1].startsWith('--')) {
      index += 1
    }
    continue
  }
  positional.push(arg)
}
const dryRun = flags.has('--dry-run')
// Tests run by default: a release is the last moment a broken build can be
// caught, and the suite is fast. `--no-tests` is the explicit escape hatch.
const runTests = !flags.has('--no-tests')
const skipPublish = flags.has('--skip-publish')
const skipRelease = flags.has('--no-release')
const otp = valueOf('--otp')
const notesFile = valueOf('--notes-file')
const bump = positional[0] ?? 'patch'

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const step = (n, msg) => console.log('\n[' + n + '] ' + msg)

function fail(message, hint) {
  console.error('\n[release] FAILED: ' + message)
  if (hint) console.error('          ' + hint)
  process.exit(1)
}

function run(cmd, args, options) {
  const opts = options ?? {}
  const res = spawnSync(cmd, args, {
    cwd: ROOT,
    stdio: opts.capture ? 'pipe' : 'inherit',
    encoding: 'utf8',
    env: process.env,
    timeout: opts.timeout ?? 0,
    shell: opts.shell === true,
  })
  if (res.error) fail(cmd + ' ' + args.join(' ') + ' could not start: ' + res.error.message)
  const out = (res.stdout ?? '') + (res.stderr ?? '')
  if (res.status !== 0) {
    if (opts.capture) fail(cmd + ' ' + args.join(' ') + ' failed (' + res.status + ')\n' + out.trim(), 'Fix the error above, then re-run.')
    process.exit(res.status ?? 1)
  }
  return out
}

function tryRun(cmd, args, shell) {
  const res = spawnSync(cmd, args, { cwd: ROOT, stdio: 'pipe', encoding: 'utf8', shell: shell === true })
  return { ok: res.status === 0, out: ((res.stdout ?? '') + (res.stderr ?? '')).trim() }
}

/** Run npm, using the CLI entry from npm run, or a shell on Windows. */
function runNpm(args, options) {
  if (NPM_CLI !== '') return run(process.execPath, [NPM_CLI].concat(args), options)
  return run(NPM, args, Object.assign({}, options, { shell: process.platform === 'win32' }))
}

function tryRunNpm(args) {
  if (NPM_CLI !== '') return tryRun(process.execPath, [NPM_CLI].concat(args))
  return tryRun(NPM, args, process.platform === 'win32')
}

function git(args, opts) {
  return run(GIT, args, opts)
}

function nextVersion(current, bumpArg) {
  if (/^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/.test(bumpArg)) return bumpArg
  const m = /^(\d+)\.(\d+)\.(\d+)/.exec(current)
  if (!m) fail('cannot parse current version "' + current + '"')
  const major = Number(m[1])
  const minor = Number(m[2])
  const patch = Number(m[3])
  if (bumpArg === 'patch') return major + '.' + minor + '.' + (patch + 1)
  if (bumpArg === 'minor') return major + '.' + (minor + 1) + '.0'
  if (bumpArg === 'major') return (major + 1) + '.0.0'
  fail('unknown bump "' + bumpArg + '"', 'Use patch, minor, major, or an explicit x.y.z version.')
}

function registryTarball(name, version) {
  const escaped = name.replace('/', '%2f')
  return 'https://registry.npmjs.org/' + escaped + '/-/' + name.split('/').pop() + '-' + version + '.tgz'
}

async function waitForUrl(url, label) {
  const deadline = Date.now() + TARBALL_WAIT_MS
  let attempts = 0
  while (Date.now() < deadline) {
    attempts += 1
    try {
      const res = await fetch(url, { headers: { range: 'bytes=0-0' } })
      if (res.status === 200 || res.status === 206) return true
    } catch {
      // network hiccup: keep polling
    }
    const left = Math.max(0, Math.round((deadline - Date.now()) / 1000))
    console.log('    ' + label + ' not visible yet (' + attempts + '), ' + left + 's left...')
    await sleep(TARBALL_POLL_MS)
  }
  return false
}

async function waitForTarball(url) {
  return waitForUrl(url, 'tarball')
}

/* 1. preflight */
const pkgPath = path.join(ROOT, 'package.json')
const pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))
if (pkg.name !== 'dsh-excalidraw-plus') {
  fail('package.json name is "' + pkg.name + '"', 'This release script is for dsh-excalidraw-plus only.')
}
const current = pkg.version
const version = nextVersion(current, bump)
const tag = 'v' + version

// npm dist-tag policy: a stable version is what users install, so it goes to
// `latest`; a pre-release ("0.3.0-beta.1") is only ever reachable by asking
// for it, so it goes to `next`. Explicit --tag overrides where that is safe.
const prerelease = version.includes('-')
const explicitTag = valueOf('--tag')
const distTag = explicitTag ?? (prerelease ? 'next' : 'latest')
if (!/^[a-z][a-z0-9-]*$/.test(distTag)) {
  fail('invalid --tag "' + distTag + '"', 'Use a lowercase npm dist-tag such as next or beta.')
}
if (distTag !== 'latest' && !prerelease) {
  fail('"' + distTag + '" cannot carry the stable version ' + version, 'Give the version a pre-release suffix (e.g. ' + version + '-beta.1), or drop --tag.')
}
if (distTag === 'latest' && prerelease) {
  fail('a pre-release must not move "latest"', 'Publish it to a tag (npm dist-tag add ' + pkg.name + '@' + version + ' latest promotes it later).')
}

step(1, 'Preflight (current ' + current + ' -> next ' + version + ', npm tag: ' + distTag + ')')
if (!existsSync(path.join(ROOT, '.git'))) fail('not a git repository')
const branch = git(['rev-parse', '--abbrev-ref', 'HEAD'], { capture: true }).trim()
if (branch !== BRANCH) fail('on branch "' + branch + '"', 'Switch to ' + BRANCH + ' before releasing.')
const dirty = git(['status', '--porcelain'], { capture: true }).trim()
if (dirty !== '') fail('working tree is not clean', 'Commit or stash these first:\n' + dirty)
const existingTag = tryRun(GIT, ['rev-parse', '-q', '--verify', 'refs/tags/' + tag])
if (existingTag.ok) fail('tag ' + tag + ' already exists')

const who = tryRunNpm(['whoami'])
const npmUser = who.ok ? who.out.split(/\r?\n/).pop() : ''
if (!skipPublish && !who.ok) {
  console.warn('    npm: not logged in on this machine (publish will need npm login or a token in ~/.npmrc).')
} else if (npmUser) {
  console.log('    npm: logged in as ' + npmUser)
}
const ghOk = tryRun(GH, ['auth', 'status']).ok
if (!ghOk && !skipRelease) console.warn('    gh: not authenticated (the GitHub release step will be skipped).')

if (dryRun) {
  step('dry-run', 'Plan:')
  console.log(
    '    build, tests, bump ' +
      current +
      ' -> ' +
      version +
      ', commit, publish to "' +
      distTag +
      '", tag ' +
      tag +
      ', push, gh release',
  )
  console.log('    Nothing was changed. Re-run without --dry-run to release.')
  process.exit(0)
}

/* 2. build */
step(2, 'Build (fonts data, editor assets, client.js)')
runNpm(['run', 'build'])
const afterBuild = git(['status', '--porcelain'], { capture: true }).trim()
if (afterBuild !== '') {
  fail('build changed tracked files', 'Commit the regenerated files first, then re-run:\n' + afterBuild)
}

if (runTests) {
  step('2.5', 'Tests (npm test)')
  runNpm(['test'], { timeout: 10 * 60 * 1000 })
} else {
  console.log('    tests skipped (--no-tests); make sure the build was verified another way')
}

/* 3. bump + commit */
step(3, 'Bump to ' + version + ' and commit')
runNpm(['version', version, '--no-git-tag-version', '--allow-same-version'])
git(['add', 'package.json', 'package-lock.json'])
git(['commit', '-m', 'chore(release): ' + tag])
console.log('    committed chore(release): ' + tag)

/* 4. publish */
if (skipPublish) {
  step(4, 'Publish skipped (--skip-publish)')
} else {
  step(4, 'Publish ' + pkg.name + '@' + version + ' to npm (tag: ' + distTag + ')')
  const publishArgs = ['publish', '--access', 'public', '--ignore-scripts', '--tag', distTag]
  if (otp) publishArgs.push('--otp=' + otp)
  const res = NPM_CLI !== ''
    ? spawnSync(process.execPath, [NPM_CLI].concat(publishArgs), { cwd: ROOT, stdio: 'inherit', env: process.env, shell: false })
    : spawnSync(NPM, publishArgs, { cwd: ROOT, stdio: 'inherit', env: process.env, shell: process.platform === 'win32' })
  if (res.status !== 0) {
    console.error([
      '',
      '[release] npm publish failed.',
      '  - EOTP / 403 two-factor authentication required: this account uses a',
      '    security key, which the CLI cannot answer from a non-interactive shell.',
      '    Use a granular access token with "bypass 2FA" in ~/.npmrc (or NPM_TOKEN),',
      '    or run the publish in an interactive terminal.',
      '  - The version was not published. Fix auth, then run:',
      '      npm publish --access public --ignore-scripts --tag ' + distTag,
      '  - The local release commit is still there; reset it with:',
      '      git reset --hard HEAD~1',
    ].join('\n'))
    process.exit(res.status ?? 1)
  }
}

/* 5. verify registry */
if (!skipPublish) {
  step(5, 'Verify the registry (npm processes new versions asynchronously)')
  // A 404 here is normal for a few minutes; only warn, never abort a publish
  // that the registry already accepted.
  const versionUrl = 'https://registry.npmjs.org/' + pkg.name.replace('/', '%2f') + '/' + version
  const metaOk = await waitForUrl(versionUrl, 'version')
  if (metaOk) console.log('    version metadata: 200')
  else console.warn('    WARNING: version metadata is still 404 after 10 minutes; check https://www.npmjs.com/package/' + pkg.name)
  const tarballUrl = registryTarball(pkg.name, version)
  const tarballOk = await waitForTarball(tarballUrl)
  if (tarballOk) console.log('    tarball: ' + tarballUrl + ' (200)')
  else console.warn('    WARNING: the tarball is still 404 after 10 minutes; re-check later: ' + tarballUrl)
}

/* 6. tag + push */
step(6, 'Tag ' + tag + ' and push')
git(['tag', '-a', tag, '-m', tag])
const pushWithRetry = (args, label) => {
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    const res = spawnSync(GIT, ['push', 'origin'].concat(args), { cwd: ROOT, stdio: 'inherit', shell: false })
    if (res.status === 0) return
    console.warn('    push ' + label + ' failed (attempt ' + attempt + '); retrying...')
    spawnSync(process.execPath, ['-e', 'setTimeout(() => {}, ' + (attempt * 3000) + ')'], { stdio: 'ignore' })
  }
  fail('git push ' + label + ' failed after 4 attempts', 'Check the network / VPN, then run the push manually.')
}
pushWithRetry(['main'], 'main')
pushWithRetry([tag], tag)

/* 7. GitHub release */
if (skipRelease || !ghOk) {
  step(7, 'GitHub release skipped')
} else {
  step(7, 'Create GitHub release ' + tag)
  const releaseArgs = ['release', 'create', tag, '--title', tag, '--verify-tag']
  if (distTag !== 'latest') releaseArgs.push('--prerelease')
  if (notesFile && existsSync(notesFile)) releaseArgs.push('--notes-file', notesFile)
  else releaseArgs.push('--generate-notes')
  const out = run(GH, releaseArgs, { capture: true }).trim()
  console.log('    ' + out.split(/\r?\n/).pop())
}

/* summary */
console.log([
  '',
  '[release] Done: ' + pkg.name + '@' + version,
  '',
  '  npm       https://www.npmjs.com/package/' + pkg.name,
  '  npm tag   ' + distTag + (distTag === 'latest' ? ' (what dsh plugin add installs)' : ' (latest is untouched)'),
  '  install   dsh plugin --profile desktop add ' + pkg.name + (distTag === 'latest' ? '' : '@' + distTag),
  '  git       ' + tag + ' pushed to origin/' + BRANCH,
  '',
  distTag === 'latest'
    ? '  Catalog: DinyDiny/dsh-excalidraw is already listed in awesome-dsh-plugin.'
    : '  Promote:  npm dist-tag add ' + pkg.name + '@' + version + ' latest',
  distTag === 'latest'
    ? '  Version bumps need no new PR: the market index rebuilds from npm and'
    : '  Pre-release: the catalog keeps the newer of the two once it is promoted;',
  distTag === 'latest'
    ? '  picks ' + version + ' up automatically.'
    : '  nothing else to do for it now.',
  '',
].join('\n'))
