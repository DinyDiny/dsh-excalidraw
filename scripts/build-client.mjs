#!/usr/bin/env node
/**
 * Bundle the client half.
 *
 * Two sources feed one `client.js`:
 *
 *  1. `src/renderer.mjs` + `src/fonts-data.mjs` + `src/client.mjs` — our own
 *     read-only view, inlined as-is (they import nothing);
 *  2. `src/editor/entry.mjs` — the right-sidebar Excalidraw editor, bundled by
 *     esbuild with React left external so it shares DSH's module table.
 *
 * Excalidraw's stylesheet travels as a string (its font URLs rewritten to the
 * plugin's own asset route) and is injected by the editor tab on mount.
 *
 * Deliberately not a general bundler for our own files: the wrapper has to be
 * exactly the host's format, so a surviving module import fails the build
 * loudly instead of emitting a broken bundle.
 */
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { build } from 'esbuild'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'))

/**
 * The module ids this bundle registers under.
 *
 * DSH >= 0.2.2-rc.5 names a browser module by the **package manifest name**
 * (`dsh-excalidraw-plus`), and its loader reports a bundle that registers any
 * other id as "loaded without registering" and never materialises it. Older
 * hosts keyed the module table on the Loader row name (`dsh-excalidraw`, from
 * `cordis.patch.yml`). Both are registered against one memoized factory, so a
 * host of either generation finds its id and only one instance ever exists.
 */
function moduleIdsOf(packageManifest) {
  const ids = [packageManifest.name]
  try {
    const patch = read('cordis.patch.yml')
    const match = /^[ \t]*name:[ \t]*['"]?([A-Za-z0-9@/._-]+)['"]?[ \t]*$/m.exec(patch)
    if (match !== null && !ids.includes(match[1])) ids.push(match[1])
  } catch {
    // A package without a bundle patch only has its manifest name.
  }
  return ids
}

const MODULE_IDS = moduleIdsOf(manifest)
const MODULE_ID = MODULE_IDS[MODULE_IDS.length - 1]

/** Where the host serves the editor's own assets (fonts). */
const ASSET_BASE = '/excalidraw/editor-assets'

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8')
}

/** Drop ESM syntax so the body can live inside the loader factory closure. */
function stripModuleSyntax(source, rel) {
  const out = source
    .replace(/^[ \t]*import\s+[^;\n]*;?[ \t]*$/gm, '')
    .replace(/\bexport\s+default\s+(function|class)\b/g, '$1')
    .replace(/\bexport\s+(function|class|const|let|var)\b/g, '$1')
    .replace(/^[ \t]*export\s*\{[^}]*\};?[ \t]*$/gm, '')
  const leftover = out.split('\n').find((line) => /^\s*(import|export)\s/.test(line))
  if (leftover !== undefined) {
    throw new Error(`${rel}: module syntax survived the strip: ${leftover.trim()}`)
  }
  return out.trimEnd()
}

/** Excalidraw's stylesheet, with its relative font URLs made absolute. */
function editorCss() {
  // The package does not export `./package.json`; resolve its entry instead.
  const entry = require.resolve('@excalidraw/excalidraw')
  const packageDir = path.dirname(path.dirname(path.dirname(entry)))
  const excalidrawCss = fs.readFileSync(path.join(packageDir, 'dist', 'prod', 'index.css'), 'utf8')
  const vendor = excalidrawCss
    .replace(/url\((['"]?)\.\//g, `url($1${ASSET_BASE}/`)
    .replace(/url\((['"]?)(fonts\/)/g, `url($1${ASSET_BASE}/$2`)
  const own = read('src/editor/editor.css')
  return `${vendor}\n${own}`
}

/** The editor module: ESM in, CommonJS out, React resolved by the host loader. */
async function editorBundle() {
  const result = await build({
    absWorkingDir: ROOT,
    entryPoints: [path.join(ROOT, 'src/editor/entry.mjs')],
    bundle: true,
    write: false,
    format: 'cjs',
    platform: 'browser',
    target: ['chrome110', 'safari16', 'firefox115'],
    minify: true,
    legalComments: 'none',
    // React comes from DSH's module table. Mermaid (2.5 MiB with its parser and
    // cytoscape) is only reachable from the "Mermaid to Excalidraw" dialog, so
    // it stays out of the bundle: that one dialog is unavailable instead of
    // every page paying for it.
    external: ['react', 'react-dom', 'react-dom/client', 'react/jsx-runtime', 'mermaid', 'mermaid/*'],
    loader: { '.woff2': 'dataurl', '.woff': 'dataurl', '.png': 'dataurl', '.svg': 'dataurl' },
    define: {
      'process.env.NODE_ENV': '"production"',
      'process.env.IS_PREACT': '"false"',
      'process.env.NODE': '"production"',
    },
    logLevel: 'warning',
  })
  if (result.outputFiles === undefined || result.outputFiles.length !== 1) {
    throw new Error('editor bundle must be exactly one file')
  }
  return result.outputFiles[0].text
}

// The signature covers every input the bundle depends on, with length prefixes
// so bytes cannot slide across a part boundary.
function signatureOf(parts) {
  const hash = createHash('sha256')
  for (const [name, text] of parts) {
    const bytes = Buffer.from(text, 'utf8')
    hash.update(`${name}:${bytes.length}\n`)
    hash.update(bytes)
  }
  return hash.digest('hex').slice(0, 16)
}

const editor = await editorBundle()
const css = editorCss()
const sources = {
  renderer: read('src/renderer.mjs'),
  fonts: read('src/fonts-data.mjs'),
  client: read('src/client.mjs'),
  editorPlugin: read('src/editor/plugin.mjs'),
  build: read('scripts/build-client.mjs'),
}
const sourceSignature = signatureOf([
  ['src/renderer.mjs', sources.renderer],
  ['src/fonts-data.mjs', sources.fonts],
  ['src/client.mjs', sources.client],
  ['src/editor/plugin.mjs', sources.editorPlugin],
  ['src/editor/entry.mjs', read('src/editor/entry.mjs')],
  ['src/editor/editor.css', read('src/editor/editor.css')],
  ['scripts/build-client.mjs', sources.build],
  ['excalidraw', manifest.devDependencies?.['@excalidraw/excalidraw'] ?? ''],
])

const banner = [
  '/**',
  ' * GENERATED FILE — edit the sources under src/ and run `npm run build`.',
  ` * sources-signature: ${sourceSignature}`,
  " * Registers the dsh-excalidraw client half into DSH's browser module table.",
  ' */',
].join('\n')

const body = [
  banner,
  '(function () {',
  '  let instance;',
  '  function factory(require) {',
  '    if (instance !== undefined) return instance;',
  "    const React = require('react');",
  '',
  '    // ── @excalidraw/excalidraw (esbuild, React external) ───────────────',
  '    // Kept behind a function: the editor module initialises browser globals,',
  '    // so a Node test harness (and any non-browser host) must be able to load',
  '    // the bundle without materialising it.',
  '    function __loadEditorModule() {',
  '      const module = { exports: {} };',
  '      const exports = module.exports;',
  editor,
  '      return module.exports;',
  '    }',
  `    const __editorCss = ${JSON.stringify(css)};`,
  '',
  '    // ── inlined src/renderer.mjs ───────────────────────────────────────',
  stripModuleSyntax(sources.renderer, 'src/renderer.mjs'),
  '',
  '    // ── inlined src/fonts-data.mjs ─────────────────────────────────────',
  stripModuleSyntax(sources.fonts, 'src/fonts-data.mjs'),
  '',
  '    // ── inlined src/editor/plugin.mjs (no imports) ────────────────────',
  stripModuleSyntax(sources.editorPlugin, 'src/editor/plugin.mjs'),
  '',
  '    // ── inlined src/client.mjs ────────────────────────────────────────',
  stripModuleSyntax(sources.client, 'src/client.mjs'),
  '',
  '    const base = createPlugin(React);',
  '    const editor = createEditorPlugin(React, { css: __editorCss, load: __loadEditorModule });',
  '    instance = {',
  "      inject: ['slots', 'locale', 'sidebarRightTabs'],",
  '      __test: Object.assign({}, base.__test, { editor: editor.__test }),',
  '      apply(ctx) {',
  '        base.apply(ctx);',
  '        editor.apply(ctx);',
  '      },',
  '    };',
  '    return instance;',
  '  }',
  '  // One factory, one instance, both generations of module id (see MODULE_IDS).',
  ...MODULE_IDS.map((id) => `  window.__ModuleLoader__.load({ id: ${JSON.stringify(id)}, factory });`),
  '})();',
  '',
].join('\n')

const target = path.join(ROOT, 'client.js')
fs.writeFileSync(target, body)
const size = fs.statSync(target).size
console.log(`client.js: ${(size / 1024 / 1024).toFixed(2)} MiB (id=${MODULE_ID})`)
if (size > 16 * 1024 * 1024) throw new Error(`client.js is ${size} bytes; the client bundle must stay under 16 MiB`)
