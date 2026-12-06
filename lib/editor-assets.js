/**
 * Serve the Excalidraw editor's own assets (its web fonts) from this package.
 *
 * The editor resolves every relative font URL against
 * `window.EXCALIDRAW_ASSET_PATH`, which the client half points at
 * `/excalidraw/editor-assets/`. Nothing here is generated per request: the files
 * are copied from the Excalidraw package into `assets/excalidraw/` at build time,
 * so the plugin ships no runtime dependency and makes no third-party request.
 */

import { createReadStream } from 'node:fs'
import { stat } from 'node:fs/promises'
import { extname, join, normalize, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

/** The prefix the editor's assets are served under. */
export const EDITOR_ASSET_PREFIX = '/excalidraw/editor-assets/'
/** The same prefix in the form `webServer.register({ kind: 'prefix' })` wants. */
export const EDITOR_ASSET_PATH = '/excalidraw/editor-assets'

/** The copied asset tree. */
export const EDITOR_ASSET_ROOT = fileURLToPath(new URL('../assets/excalidraw/', import.meta.url))

/** Only the file kinds the editor actually loads. */
const MEDIA_TYPES = Object.freeze({
  '.woff2': 'font/woff2',
  '.woff': 'font/woff',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
})

/**
 * Build the asset route handler.
 *
 * @param {{connection?: {requestRejection?: (request: unknown) => number | undefined}, logger?: {warn?: Function}}} [deps]
 * @returns {(request: object, response: object) => Promise<void>}
 */
export function createEditorAssetHandler({ connection, logger } = {}) {
  const trusted = (request) => {
    try {
      return connection?.requestRejection?.(request) === undefined
    } catch {
      return false
    }
  }

  const refuse = (response, status, code, message) => {
    if (response.headersSent === true) {
      response.destroy?.()
      return
    }
    response.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' })
    response.end(JSON.stringify({ error: code, message }))
  }

  return async function editorAssetHandler(request, response) {
    if (!trusted(request)) {
      refuse(response, 403, 'forbidden', 'untrusted caller')
      return
    }
    const method = String(request.method ?? 'GET').toUpperCase()
    if (method !== 'GET' && method !== 'HEAD') {
      refuse(response, 405, 'bad-request', 'method not allowed: use GET')
      return
    }
    let url
    try {
      url = new URL(request.url ?? '/', 'http://localhost')
    } catch {
      refuse(response, 404, 'no-asset', 'no such asset')
      return
    }
    let relative
    try {
      relative = decodeURIComponent(url.pathname.slice(EDITOR_ASSET_PREFIX.length))
    } catch {
      refuse(response, 404, 'no-asset', 'no such asset')
      return
    }
    // A malformed escape, a NUL byte, a query trick or a traversal attempt all
    // end here, before the filesystem is touched.
    if (relative === '' || relative.includes('\0') || relative.split('/').some((part) => part === '..' || part === '.')) {
      refuse(response, 404, 'no-asset', 'no such asset')
      return
    }
    const type = MEDIA_TYPES[extname(relative).toLowerCase()]
    if (type === undefined) {
      refuse(response, 404, 'no-asset', 'no such asset')
      return
    }
    const file = normalize(join(EDITOR_ASSET_ROOT, relative))
    if (!file.startsWith(EDITOR_ASSET_ROOT.endsWith(sep) ? EDITOR_ASSET_ROOT : EDITOR_ASSET_ROOT + sep)) {
      refuse(response, 404, 'no-asset', 'no such asset')
      return
    }
    let info
    try {
      info = await stat(file)
    } catch {
      refuse(response, 404, 'no-asset', 'no such asset')
      return
    }
    if (!info.isFile()) {
      refuse(response, 404, 'no-asset', 'no such asset')
      return
    }
    response.writeHead(200, {
      'content-type': type,
      'content-length': String(info.size),
      'cache-control': 'public, max-age=31536000, immutable',
      'x-content-type-options': 'nosniff',
    })
    if (method === 'HEAD') {
      response.end()
      return
    }
    const stream = createReadStream(file)
    stream.on('error', (error) => {
      logger?.warn?.(`dsh-excalidraw: could not serve editor asset "${relative}": ${error?.message ?? error}`)
      response.destroy?.()
    })
    stream.pipe(response)
  }
}
