#!/usr/bin/env node
/**
 * Copy the Excalidraw assets the editor tab loads at run time into the package,
 * so the plugin stays self-contained and serves them from its own HTTP route.
 *
 * Only the production fonts are needed: the canvas fetches them lazily (per
 * family, per unicode range) through `window.EXCALIDRAW_ASSET_PATH`, which the
 * client points at `/excalidraw/editor-assets/`.
 */
import fs from 'node:fs'
import path from 'node:path'
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const require = createRequire(import.meta.url)
// The package does not export `./package.json`; resolve its entry instead.
const packageDir = path.dirname(path.dirname(path.dirname(require.resolve('@excalidraw/excalidraw'))))
const from = path.join(packageDir, 'dist', 'prod', 'fonts')
const to = path.join(ROOT, 'assets', 'excalidraw', 'fonts')

function copyTree(source, target) {
  fs.mkdirSync(target, { recursive: true })
  let files = 0
  for (const entry of fs.readdirSync(source, { withFileTypes: true })) {
    const fromPath = path.join(source, entry.name)
    const toPath = path.join(target, entry.name)
    if (entry.isDirectory()) {
      files += copyTree(fromPath, toPath)
    } else {
      fs.copyFileSync(fromPath, toPath)
      files += 1
    }
  }
  return files
}

if (!fs.existsSync(from)) throw new Error(`Excalidraw fonts not found: ${from}`)
fs.rmSync(to, { recursive: true, force: true })
const copied = copyTree(from, to)
let bytes = 0
for (const entry of fs.readdirSync(to, { recursive: true, withFileTypes: true })) {
  if (entry.isFile()) bytes += fs.statSync(path.join(entry.parentPath ?? entry.path, entry.name)).size
}
console.log(`editor assets: ${copied} files, ${(bytes / 1024 / 1024).toFixed(2)} MiB in assets/excalidraw/fonts`)
