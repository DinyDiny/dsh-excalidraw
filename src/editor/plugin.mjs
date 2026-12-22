/**
 * The right-sidebar Excalidraw tab: registration, persistence and the React
 * surface that hosts the editor.
 *
 * This module imports nothing. The build inlines it into the client bundle
 * (where `createEditorPlugin` is called with `load`, which materialises the
 * esbuild-bundled Excalidraw library on first render), and a Node harness can
 * exercise the registration without a DOM.
 */

/** Tab type identity: unique across every sidebar-right registration. */
export const EDITOR_TAB_ID = 'dsh-excalidraw/editor'
/** The user-visible tab kind (what `ctx.sidebarRight.openTab` names). */
export const EDITOR_KIND = 'excalidraw'
/** Locale namespace for the editor copy. */
export const EDITOR_NS = 'dshExcalidrawEditor'
/** Where the host serves the editor's own fonts. */
export const EDITOR_ASSET_BASE = '/excalidraw/editor-assets/'

/**
 * The editor languages offered in the tab toolbar.
 *
 * `auto` follows DSH's own UI language; every other entry is an Excalidraw
 * language code. Excalidraw ships 55 locale files inside the bundle, so adding
 * a language is one line here (plus a `DICT` entry when the toolbar copy should
 * follow it).
 */
export const EDITOR_LANGUAGES = Object.freeze([
  { id: 'auto', key: 'lang.auto', shortKey: 'lang.auto.short' },
  { id: 'zh-CN', label: '简体中文', short: '中文' },
  { id: 'en', label: 'English', short: 'EN' },
])

/** localStorage key holding the user's choice (per device, not per workspace). */
export const LANGUAGE_STORAGE_KEY = 'dsh.excalidraw.editor-language'

/** Prefix families `auto` maps from a DSH locale id to an Excalidraw code. */
const LOCALE_FAMILIES = Object.freeze([
  ['zh-TW', ['zh-tw', 'zh-hk', 'zh-hant']],
  ['zh-CN', ['zh']],
  ['ja-JP', ['ja']],
  ['ko-KR', ['ko']],
  ['de-DE', ['de']],
  ['fr-FR', ['fr']],
  ['es-ES', ['es']],
  ['ru-RU', ['ru']],
  ['pt-BR', ['pt']],
  ['it-IT', ['it']],
  ['nl-NL', ['nl']],
  ['pl-PL', ['pl']],
  ['tr-TR', ['tr']],
  ['vi-VN', ['vi']],
  ['th-TH', ['th']],
])

/** The Excalidraw language code for a stored choice and the DSH locale id. */
export function resolveLanguage(choice, dshLocale) {
  const picked = typeof choice === 'string' ? choice.trim() : ''
  if (picked !== '' && picked !== 'auto') return picked
  const id = String(dshLocale ?? '').toLowerCase()
  for (const [code, prefixes] of LOCALE_FAMILIES) {
    if (prefixes.some((prefix) => id.startsWith(prefix))) return code
  }
  return 'en'
}

/** The toolbar dictionary for one Excalidraw language code. */
export function dictFor(language) {
  const id = String(language ?? '').toLowerCase()
  if (id.startsWith('zh')) return DICT.zh
  return DICT.en
}

/** The locale id out of whatever shape the locale service publishes. */
function pickLocaleId(snapshot) {
  if (snapshot === null || typeof snapshot !== 'object') return undefined
  for (const key of ['id', 'locale', 'language', 'code']) {
    const value = snapshot[key]
    if (typeof value === 'string' && value !== '') return value
  }
  return undefined
}

function readLanguageChoice() {
  try {
    const stored = localStorage.getItem(LANGUAGE_STORAGE_KEY)
    if (typeof stored === 'string' && stored !== '') return stored
  } catch {
    /* private mode or no storage */
  }
  return 'auto'
}

function writeLanguageChoice(id) {
  try {
    localStorage.setItem(LANGUAGE_STORAGE_KEY, id)
  } catch {
    /* private mode or no storage */
  }
}

/** localStorage key holding the canvas background preset (per device). */
export const BACKGROUND_STORAGE_KEY = 'dsh.excalidraw.editor-background'

/**
 * The canvas backgrounds offered in the tab toolbar.
 *
 * A dark DSH theme makes every Excalidraw canvas dark, which is wrong for
 * diagrams meant to be read or exported on white. `auto` keeps the theme
 * behaviour; every other entry is an explicit colour, with a light half and a
 * dark half so both are one click away.
 */
export const BACKGROUND_PRESETS = Object.freeze([
  { id: 'auto', key: 'bg.auto' },
  { id: 'white', key: 'bg.white', color: '#ffffff' },
  { id: 'paper', key: 'bg.paper', color: '#f7f4ed' },
  { id: 'mist', key: 'bg.mist', color: '#eef2f7' },
  { id: 'sage', key: 'bg.sage', color: '#eef4ec' },
  { id: 'black', key: 'bg.black', color: '#000000' },
  { id: 'ink', key: 'bg.ink', color: '#111417' },
  { id: 'slate', key: 'bg.slate', color: '#1e2430' },
  { id: 'navy', key: 'bg.navy', color: '#0d1a2b' },
])

/** The preset for a stored id, falling back to `auto`. */
export function presetById(id) {
  const wanted = typeof id === 'string' ? id : ''
  return BACKGROUND_PRESETS.find((preset) => preset.id === wanted) ?? BACKGROUND_PRESETS[0]
}

/**
 * The canvas colour a preset choice means.
 *
 * An explicit preset wins; `auto` keeps the colour the scene already stores
 * (the editor saved it with the document) and otherwise follows the theme, with
 * the same two defaults Excalidraw uses on its own.
 */
export function backgroundFor(choice, dark, storedColor) {
  const preset = presetById(choice)
  if (preset.color !== undefined) return preset.color
  if (typeof storedColor === 'string' && storedColor.trim() !== '') return storedColor
  return dark === true ? '#121212' : '#ffffff'
}

function readBackgroundChoice() {
  try {
    const stored = localStorage.getItem(BACKGROUND_STORAGE_KEY)
    if (typeof stored === 'string' && presetById(stored).id === stored) return stored
  } catch {
    /* private mode or no storage */
  }
  return 'auto'
}

function writeBackgroundChoice(id) {
  try {
    localStorage.setItem(BACKGROUND_STORAGE_KEY, id)
  } catch {
    /* private mode or no storage */
  }
}

const DICT = {
  en: {
    'tab.title': 'Excalidraw',
    'tab.guide': 'Draw or edit the diagram here',
    loading: 'Loading scene…',
    empty: 'No scene yet.',
    'new': 'New',
    'new.name': 'Scene name',
    create: 'Create',
    cancel: 'Cancel',
    retry: 'Retry',
    delete: 'Delete',
    'delete.ask': 'Delete this scene?',
    'delete.failed': 'Could not delete the scene',
    saving: 'Saving…',
    saved: 'Saved',
    dirty: 'Unsaved changes',
    failed: 'Save failed',
    'reload.banner': 'This scene changed on disk.',
    'reload.action': 'Load the new version',
    'load.failed': 'Could not load the scene',
    'save.failed': 'Could not save the scene',
    'scene.label': 'Scene',
    'scene.draft': 'New scene',
    'file.mode': 'Workspace file',
    'file.changed': 'This file changed on disk.',
    'file.reload': 'Reload from disk',
    'editor.unavailable': 'The Excalidraw editor could not be loaded.',
    'lang.label': 'Editor language',
    'lang.auto': 'Automatic',
    'lang.auto.short': 'Auto',
    'bg.label': 'Canvas background',
    'bg.auto': 'Follow theme',
    'bg.white': 'White',
    'bg.paper': 'Paper',
    'bg.mist': 'Mist',
    'bg.sage': 'Sage',
    'bg.black': 'Black',
    'bg.ink': 'Ink',
    'bg.slate': 'Slate',
    'bg.navy': 'Navy',
    'readable.label': 'DSH readable',
    'readable.hint': 'Tell the agent about this canvas in its system prompt. Off: the plugin injects no prompt section at all.',
  },
  zh: {
    'tab.title': 'Excalidraw',
    'tab.guide': '在这里直接画图或修改图',
    loading: '正在载入场景…',
    empty: '还没有场景。',
    'new': '新建',
    'new.name': '场景名称',
    create: '创建',
    cancel: '取消',
    retry: '重试',
    delete: '删除',
    'delete.ask': '删除这个场景？',
    'delete.failed': '无法删除场景',
    saving: '保存中…',
    saved: '已保存',
    dirty: '有未保存的修改',
    failed: '保存失败',
    'reload.banner': '磁盘上的场景已更新。',
    'reload.action': '载入新版本',
    'load.failed': '无法载入场景',
    'save.failed': '无法保存场景',
    'scene.label': '场景',
    'scene.draft': '新场景',
    'file.mode': '工作区文件',
    'file.changed': '磁盘上的文件已更新。',
    'file.reload': '重新载入',
    'editor.unavailable': 'Excalidraw 编辑器加载失败。',
    'lang.label': '编辑器语言',
    'lang.auto': '跟随 DSH',
    'lang.auto.short': '自动',
    'bg.label': '画布背景',
    'bg.auto': '跟随主题',
    'bg.white': '白色',
    'bg.paper': '纸张',
    'bg.mist': '雾蓝',
    'bg.sage': '浅绿',
    'bg.black': '纯黑',
    'bg.ink': '墨黑',
    'bg.slate': '石板',
    'bg.navy': '深海',
    'readable.label': 'DSH可读',
    'readable.hint': '让智能体的系统提示词知道这块画布的存在。关闭后插件不再注入任何提示词段落。',
  },
}

/** App state keys worth restoring; everything else is rebuilt by the editor. */
const APP_STATE_KEYS = [
  'viewBackgroundColor',
  'gridSize',
  'gridStep',
  'gridModeEnabled',
  'currentItemStrokeColor',
  'currentItemBackgroundColor',
  'currentItemFillStyle',
  'currentItemStrokeWidth',
  'currentItemStrokeStyle',
  'currentItemRoughness',
  'currentItemOpacity',
  'currentItemFontFamily',
  'currentItemFontSize',
  'currentItemTextAlign',
  'currentItemStrokeSharpness',
  'currentItemArrowType',
  'scrollX',
  'scrollY',
  'zoom',
]

function textOf(value) {
  return typeof value === 'string' ? value.trim() : ''
}

function slugify(name, fallback) {
  const ascii = textOf(name)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64)
  return ascii !== '' ? ascii : fallback
}

function normalizeDocument(raw) {
  if (raw === null || typeof raw !== 'object') return { elements: [], appState: {}, files: {} }
  const document = Array.isArray(raw) ? { elements: raw } : raw
  return {
    elements: Array.isArray(document.elements) ? document.elements : [],
    appState: document.appState !== null && typeof document.appState === 'object' ? document.appState : {},
    files: document.files !== null && typeof document.files === 'object' ? document.files : {},
  }
}

function initialAppState(appState) {
  const picked = {}
  if (appState !== null && typeof appState === 'object') {
    for (const key of APP_STATE_KEYS) {
      if (appState[key] !== undefined) picked[key] = appState[key]
    }
  }
  return picked
}

/** The plain navigation snapshot of one tab (tolerates both snapshot and plain shapes). */
function navigationOfTab(tab) {
  try {
    return typeof tab?.navigation?.getSnapshot === 'function'
      ? tab.navigation.getSnapshot()
      : tab?.navigation
  } catch {
    return undefined
  }
}

/** Read the slug an `openTab` call carried in its navigation params, if any. */
function slugOfTab(tab) {
  const value = navigationOfTab(tab)?.params?.slug
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : undefined
}

/**
 * The workspace file a `dsh-resource://file/...` address names, or `undefined`
 * for a page address: `{ sessionId?, path }`. The sidebar's file tree hands us
 * the address in `navigation.address`; the same shape as DSH's own file viewer.
 * A session-scoped address names the session whose workspace resolves `path`,
 * and that session is authoritative for `/excalidraw/api/file`.
 */
function fileResourceOfAddress(address) {
  if (typeof address !== 'string') return undefined
  const prefix = 'dsh-resource://file/'
  if (!address.startsWith(prefix)) return undefined
  try {
    const end = address.search(/[?#]/)
    const parts = address.slice(prefix.length, end === -1 ? undefined : end).split('/').map((part) => decodeURIComponent(part))
    const scope = parts.shift()
    if (scope === 'session') {
      const sessionId = parts.shift()
      if (sessionId === undefined || sessionId === '' || parts.length === 0) return undefined
      return { sessionId, path: parts.join('/') }
    }
    if (scope === 'absolute') {
      const unc = parts[0] === '' && parts.length > 1
      const segments = unc ? parts.slice(1) : parts
      if (segments.length === 0 || segments[0] === '') return undefined
      const joined = segments.join('/')
      if (unc) return { path: `//${joined}` }
      return { path: /^[A-Za-z]:$/.test(segments[0]) ? joined : `/${joined}` }
    }
  } catch {
    /* malformed percent escape: not a file address */
  }
  return undefined
}

/** The path a `dsh-resource://file/...` address names (test/helper convenience). */
function filePathOfAddress(address) {
  return fileResourceOfAddress(address)?.path
}

/** The workspace file resource a tab is showing, if it is one. */
function fileResourceOfTab(tab) {
  const navigation = navigationOfTab(tab)
  const address = typeof navigation?.address === 'string' && navigation.address !== ''
    ? navigation.address
    : (typeof tab?.contentId === 'string' ? tab.contentId : undefined)
  return fileResourceOfAddress(address)
}

/** The workspace path a resource tab is showing, if it is one. */
function filePathOfTab(tab) {
  return fileResourceOfTab(tab)?.path
}

/** Last path segment of an already-decoded file path. */
function basenameOfFile(path) {
  if (typeof path !== 'string') return ''
  const trimmed = path.replace(/[\\/]+$/, '')
  return trimmed.slice(Math.max(trimmed.lastIndexOf('/'), trimmed.lastIndexOf('\\')) + 1)
}

/**
 * The saved scene a fresh editor tab should show: an explicitly requested
 * slug when it exists, otherwise the newest saved scene. `undefined` means
 * the workspace has no saved scene yet and the editor starts an unsaved draft.
 */
export function pickInitialSlug(items, requested) {
  const rows = Array.isArray(items)
    ? items.filter((entry) => entry !== null && typeof entry === 'object' && typeof entry.slug === 'string' && entry.slug !== '')
    : []
  const wanted = typeof requested === 'string' ? requested.trim() : ''
  if (wanted !== '' && rows.some((entry) => entry.slug === wanted)) return wanted
  if (rows.length === 0) return undefined
  let best = rows[0]
  for (const entry of rows) {
    const at = Number(entry.updatedAt)
    const bestAt = Number(best.updatedAt)
    if (Number.isFinite(at) && (!Number.isFinite(bestAt) || at > bestAt)) best = entry
  }
  return best.slug
}

/** First slug of `base`, `base-2`, `base-3`… not already present in `items`. */
export function uniqueSlug(base, items) {
  const taken = new Set((Array.isArray(items) ? items : []).map((entry) => entry?.slug).filter((value) => typeof value === 'string'))
  if (!taken.has(base)) return base
  const stem = base.slice(0, 56)
  for (let n = 2; n < 10000; n += 1) {
    const candidate = `${stem}-${n}`
    if (!taken.has(candidate)) return candidate
  }
  return `${stem}-${Date.now().toString(36)}`
}

/** Best-effort light/dark detection from the theme snapshot, then the document. */
function isDarkTheme(snapshot) {
  const named = String(snapshot?.theme ?? snapshot?.id ?? snapshot?.mode ?? snapshot?.resolved ?? '').toLowerCase()
  if (named.includes('dark')) return true
  if (named.includes('light')) return false
  if (typeof document === 'undefined') return false
  try {
    const scheme = String(globalThis.getComputedStyle?.(document.documentElement)?.colorScheme ?? '').toLowerCase()
    if (scheme.includes('dark')) return true
    if (scheme.includes('light')) return false
  } catch {
    /* fall through */
  }
  return false
}

function styleElement(css) {
  if (typeof document === 'undefined' || typeof css !== 'string' || css === '') return () => {}
  const previous = document.querySelector('style[data-plugin="dsh-excalidraw"][data-plugin-css="editor"]')
  if (previous !== null && previous.textContent === css) return () => {}
  const element = document.createElement('style')
  element.dataset.plugin = 'dsh-excalidraw'
  element.dataset.pluginCss = 'editor'
  element.textContent = css
  document.head.appendChild(element)
  return () => {
    element.remove()
  }
}

/**
 * Build the editor plugin object.
 *
 * @param {object} React - DSH's React, from the browser module table.
 * @param {{css?: string, base?: string, load?: () => {Excalidraw: Function, serializeAsJSON: Function}}} [options]
 * @returns {{apply: Function}}
 */
export function createEditorPlugin(React, options = {}) {
  const base = textOf(options.base) === '' ? '/excalidraw/api' : textOf(options.base)
  const css = typeof options.css === 'string' ? options.css : ''
  const load = typeof options.load === 'function' ? options.load : () => { throw new Error('no editor loader') }
  const h = React.createElement
  const { useCallback, useEffect, useMemo, useRef, useState } = React
  // Reporting is a browser affordance; a Node harness has no page to report on.
  const reporting = typeof window !== 'undefined' && typeof window.document === 'object'

  const apiUrl = (path, params) => {
    const search = new URLSearchParams()
    for (const [key, value] of Object.entries(params ?? {})) {
      if (value === undefined || value === null || value === '') continue
      search.set(key, String(value))
    }
    const query = search.toString()
    return `${base}${path}${query === '' ? '' : `?${query}`}`
  }

  async function failureError(response) {
    let message = `HTTP ${response.status}`
    let code
    try {
      const body = await response.json()
      const detail = textOf(body?.message)
      if (detail !== '') message = detail
      if (typeof body?.error === 'string' && body.error !== '') code = body.error
    } catch {
      /* not JSON */
    }
    const error = new Error(message)
    error.status = response.status
    if (code !== undefined) error.code = code
    return error
  }

  async function getJson(path, params) {
    const response = await fetch(apiUrl(path, params), { headers: { accept: 'application/json' } })
    if (response.ok !== true) throw await failureError(response)
    return response.json()
  }

  async function postJson(path, payload) {
    const response = await fetch(apiUrl(path, {}), {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(payload),
    })
    if (response.ok !== true) throw await failureError(response)
    return response.json()
  }

  /**
   * One line of browser-side truth, appended to
   * `<workspace>/.dsh/excalidraw/client-diagnostic.log` by the host. Nothing
   * user-facing depends on it, and it never throws.
   */
  function sendReport(stage, detail, sessionId) {
    if (reporting !== true) return
    try {
      const body = JSON.stringify({
        sessionId,
        stage,
        detail: typeof detail === 'string' ? detail : JSON.stringify(detail ?? null),
      })
      fetch(`${base}/diagnostic`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body,
      }).catch(() => {})
    } catch {
      /* diagnostics must never throw */
    }
  }

  /**
   * Keeps an editor crash inside this tab: a slot entry that throws blanks the
   * whole pane, which reads as "the tab does not open".
   */
  class EditorBoundary extends React.Component {
    constructor(props) {
      super(props)
      this.state = { error: null }
    }

    static getDerivedStateFromError(error) {
      return { error }
    }

    componentDidCatch(error) {
      try {
        console.error('[dsh-excalidraw] the Excalidraw editor crashed while rendering', error)
      } catch {
        /* logging must not throw */
      }
      try {
        this.props.onError?.(error)
      } catch {
        /* reporting must not throw */
      }
    }

    render() {
      if (this.state.error !== null) {
        const detail = this.state.error instanceof Error ? this.state.error.message : String(this.state.error)
        return h('div', { className: 'dsh-exc-hint' }, `${this.props.label}: ${detail}`)
      }
      return this.props.children
    }
  }

  /**
   * The live Excalidraw surface shared by the scene-library editor and the
   * workspace-file editor. It owns the MainMenu tunnel (with our background
   * presets) and the standard UI options; the owner supplies persistence.
   */
  function ExcalidrawSurface(props) {
    const { library, loaded, body, dark, editorLanguage, background, chooseBackground, t, apiRef, onChange, report, remountKey, loadError } = props
    if (library === null) {
      const detail = loaded.error instanceof Error ? loaded.error.message : String(loaded.error ?? '')
      return h('div', { className: 'dsh-exc-hint' }, `${t('editor.unavailable')}${detail === '' ? '' : ` ${detail}`}`)
    }
    if (typeof loadError === 'string' && loadError !== '') {
      return h('div', { className: 'dsh-exc-hint dsh-exc-hint-error', role: 'alert' }, `${t('load.failed')}: ${loadError}`)
    }
    if (body === null) return h('div', { className: 'dsh-exc-hint' }, t('loading'))
    const backgroundOptions = BACKGROUND_PRESETS.filter((preset) => typeof preset.color === 'string')
    // Excalidraw swaps its main menu for host children (the menu tunnel). We
    // render the standard items and replace the fixed canvas-background
    // swatches with our presets: the built-in five are light colours that the
    // dark theme's `--theme-filter` inverts into five dark squares, and none
    // of them is a dark background.
    const menu = typeof library.MainMenu === 'function' ? h(library.MainMenu, null,
      h(library.MainMenu.DefaultItems.Export),
      h(library.MainMenu.DefaultItems.SaveAsImage),
      h(library.MainMenu.DefaultItems.SearchMenu),
      h(library.MainMenu.DefaultItems.Help),
      h(library.MainMenu.DefaultItems.ClearCanvas),
      h(library.MainMenu.Separator),
      h(library.MainMenu.Group, { title: 'Excalidraw links' }, h(library.MainMenu.DefaultItems.Socials)),
      h(library.MainMenu.Separator),
      h('div', { className: 'dsh-exc-bgmenu' },
        h('div', { className: 'dsh-exc-bgmenu-label' }, t('bg.label')),
        h('div', { className: 'dsh-exc-swatches', role: 'group', 'aria-label': t('bg.label') },
          h('button', {
            type: 'button',
            key: 'auto',
            className: `dsh-exc-swatch dsh-exc-swatch-auto${background === 'auto' ? ' is-active' : ''}`,
            title: t('bg.auto'),
            'aria-label': t('bg.auto'),
            'data-testid': 'dsh-exc-swatch-auto',
            onClick: () => chooseBackground('auto'),
          }),
          backgroundOptions.map((preset) => h('button', {
            type: 'button',
            key: preset.id,
            className: `dsh-exc-swatch${background === preset.id ? ' is-active' : ''}`,
            title: `${t(preset.key)} · ${preset.color}`,
            'aria-label': t(preset.key),
            'data-testid': `dsh-exc-swatch-${preset.id}`,
            style: { backgroundColor: preset.color },
            onClick: () => chooseBackground(preset.id),
          })),
        ),
      ),
    ) : null
    return h('div', { className: 'dsh-exc-canvas' },
      h(EditorBoundary, { label: t('editor.unavailable'), onError: (error) => report('render-error', String(error?.message ?? error)) },
        h(library.Excalidraw, {
          key: remountKey,
          initialData: {
            elements: body.elements,
            appState: {
              ...initialAppState(body.appState),
              // The chosen preset wins; `auto` keeps the scene's own colour or
              // the theme default, so opening a saved scene looks as it was.
              viewBackgroundColor: backgroundFor(background, dark, body.appState?.viewBackgroundColor),
            },
            files: body.files,
            scrollToContent: true,
          },
          theme: dark ? 'dark' : 'light',
          // Excalidraw re-reads this prop on update (componentDidUpdate →
          // updateLanguage), so switching the toolbar choice re-labels the
          // canvas in place without remounting the scene.
          langCode: editorLanguage,
          excalidrawAPI: (api) => { apiRef.current = api },
          onChange,
          UIOptions: {
            canvasActions: {
              loadScene: false,
              saveToActiveFile: false,
              export: { saveFileToDisk: true },
              saveAsImage: true,
              clearCanvas: true,
              // The default picker is replaced by ours in the menu tunnel.
              changeViewBackgroundColor: false,
            },
          },
        }, menu),
      ),
    )
  }

  /** A 14px trash glyph for the scene toolbar. */
  function trashIcon() {
    return h('svg', {
      viewBox: '0 0 16 16',
      width: 14,
      height: 14,
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.4,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      'aria-hidden': 'true',
      focusable: 'false',
    },
    h('path', { d: 'M2.5 4.5h11' }),
    h('path', { d: 'M6 4.5V3.2h4v1.3' }),
    h('path', { d: 'M3.8 4.5l.7 8.1h7l.7-8.1' }),
    h('path', { d: 'M6.5 7v3.6M9.5 7v3.6' }))
  }

  /** A 10px chevron for the compact selects. */
  function chevronIcon() {
    return h('svg', {
      viewBox: '0 0 10 10',
      width: 10,
      height: 10,
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.3,
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      'aria-hidden': 'true',
      focusable: 'false',
    }, h('path', { d: 'M2.2 3.8 5 6.6l2.8-2.8' }))
  }

  /** A 14px plus glyph for the new-scene action. */
  function plusIcon() {
    return h('svg', {
      viewBox: '0 0 16 16',
      width: 14,
      height: 14,
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: 1.5,
      strokeLinecap: 'round',
      'aria-hidden': 'true',
      focusable: 'false',
    }, h('path', { d: 'M8 3v10M3 8h10' }))
  }

  function LibraryEditor(props) {
    useEffect(() => styleElement(css), [])
    const sessionId = props.sessionId
    const report = (stage, detail) => sendReport(stage, detail, sessionId)
    useEffect(() => {
      report('mounted', { library: loaded.api !== null, theme: dark ? 'dark' : 'light' })
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
    const theme = typeof props.useTheme === 'function' ? props.useTheme((value) => value) : undefined
    const dark = isDarkTheme(theme)
    // The injected locale hook publishes whatever shape the locale service uses;
    // `document.documentElement.lang` covers a host that does not inject it.
    const localeSnapshot = typeof props.useLocale === 'function' ? props.useLocale((value) => value) : undefined
    const [language, setLanguage] = useState(readLanguageChoice)
    const [background, setBackground] = useState(readBackgroundChoice)
    // Whether the plugin injects its system-prompt section. The host owns the
    // value (and persists it); this is a mirror refreshed on mount. Off until
    // the host says otherwise, so a failed read never opts a user in silently.
    const [readable, setReadable] = useState(false)
    useEffect(() => {
      let live = true
      getJson('/prompt')
        .then((value) => {
          if (live === true && typeof value?.enabled === 'boolean') setReadable(value.enabled)
        })
        .catch(() => {
          /* an older host has no switch: keep the default */
        })
      return () => {
        live = false
      }
    }, [])
    const dshLocale = pickLocaleId(localeSnapshot)
      ?? (typeof document !== 'undefined' ? document.documentElement?.lang : undefined)
    const editorLanguage = resolveLanguage(language, dshLocale)
    const t = (key) => {
      if (language !== 'auto' || typeof props.t !== 'function') {
        const dict = dictFor(editorLanguage)
        const local = dict[key]
        if (typeof local === 'string') return local
      }
      return typeof props.t === 'function' ? props.t(key) : key
    }
    const tab = typeof props.useTabInfo === 'function' ? props.useTabInfo().tab : undefined
    const requestedSlug = slugOfTab(tab)
    const navigation = navigationOfTab(tab)
    const navRevision = Number.isFinite(navigation?.revision) ? navigation.revision : 0
    const initialSlugRef = useRef(requestedSlug ?? 'architecture')
    const loaded = useMemo(() => {
      try {
        return { api: load(), error: null }
      } catch (error) {
        // Never blank the slot: report the reason in the panel and in the
        // console, because this is the one failure a user cannot work around.
        try {
          console.error('[dsh-excalidraw] the Excalidraw bundle failed to initialise', error)
        } catch {
          /* logging must not throw */
        }
        return { api: null, error }
      }
    }, [])
    const library = loaded.api

    const [slug, setSlug] = useState(initialSlugRef.current)
    const [body, setBody] = useState(null)
    const [scenes, setScenes] = useState([])
    const [status, setStatus] = useState('idle')
    const [problem, setProblem] = useState('')
    const [conflict, setConflict] = useState(false)
    const [creating, setCreating] = useState(false)
    const [confirmingDelete, setConfirmingDelete] = useState(false)
    const [draft, setDraft] = useState('')
    const [loadError, setLoadError] = useState('')
    const [loadAttempt, setLoadAttempt] = useState(0)

    const apiRef = useRef(null)
    const sceneRef = useRef({ slug: initialSlugRef.current, revision: 0, loaded: false })
    // Excalidraw's own scene version changes only when elements/files change —
    // not when the user pans, zooms or selects. Persisting on a version change
    // is what keeps an idle tab from writing forever.
    const savedVersionRef = useRef(null)
    const dirtyRef = useRef(false)
    const savingRef = useRef(false)
    const timerRef = useRef(null)
    const saveChainRef = useRef(Promise.resolve(true))
    const switchingRef = useRef(false)
    const readyRef = useRef(false)
    const aliveRef = useRef(true)
    const loadSeqRef = useRef(0)
    const lastFocusRef = useRef(undefined)
    const navRevisionRef = useRef(navRevision)
    const switchRef = useRef(null)
    const tabsRef = useRef(null)
    // Set while `api.updateScene` applies a host write, so the onChange it emits
    // is not mistaken for a user edit (that mistaken save bumped the revision,
    // the poll reloaded it, and the two sides fed each other forever).
    const applyingRef = useRef(false)
    const saveRef = useRef(null)

    const versionOf = (elements) => {
      try {
        if (library !== null && typeof library.getSceneVersion === 'function') return library.getSceneVersion(elements)
      } catch {
        /* fall through to the cheap signature */
      }
      return Array.isArray(elements) ? elements.length : 0
    }

    useEffect(() => {
      aliveRef.current = true
      return () => {
        aliveRef.current = false
      }
    }, [])

    const loadScene = useCallback(async (target) => {
      const stored = await getJson('/scene', { session: sessionId, slug: target })
      return { ...normalizeDocument(stored), slug: target }
    }, [sessionId])

    const refreshList = useCallback(async () => {
      try {
        const listed = await getJson('/scenes', { session: sessionId })
        const items = Array.isArray(listed.items) ? listed.items : []
        setScenes((previous) => {
          const signature = (rows) => JSON.stringify(rows.map((entry) => [entry.slug, entry.name, entry.updatedAt]))
          return signature(previous) === signature(items) ? previous : items
        })
        if (Number.isFinite(listed.revision)) {
          sceneRef.current.revision = Math.max(sceneRef.current.revision, listed.revision)
        }
      } catch {
        /* the list is a convenience; the scene itself still loads */
      }
    }, [sessionId])

    // First load: the scene named by the tab when it exists, otherwise the
    // newest saved scene. Only an empty workspace starts an unsaved draft; a
    // workspace whose scenes are all named something else must never show a
    // phantom "architecture" document under another scene's name.
    useEffect(() => {
      let stopped = false
      ;(async () => {
        const seq = ++loadSeqRef.current
        readyRef.current = false
        setStatus('loading')
        setProblem('')
        setLoadError('')
        try {
          const listed = await getJson('/scenes', { session: sessionId })
          if (stopped || seq !== loadSeqRef.current) return
          const items = Array.isArray(listed.items) ? listed.items : []
          setScenes((previous) => {
            const signature = (rows) => JSON.stringify(rows.map((entry) => [entry.slug, entry.name, entry.updatedAt]))
            return signature(previous) === signature(items) ? previous : items
          })
          if (Number.isFinite(listed.revision)) {
            sceneRef.current.revision = Math.max(sceneRef.current.revision, listed.revision)
          }
          const wanted = pickInitialSlug(items, requestedSlug)
          if (wanted === undefined) {
            // No saved scene yet: an empty draft that only reaches disk once
            // the user draws.
            sceneRef.current.slug = 'architecture'
            sceneRef.current.loaded = false
            savedVersionRef.current = versionOf([])
            setSlug('architecture')
            setBody({ elements: [], appState: {}, files: {}, slug: 'architecture' })
            setStatus('saved')
            setProblem('')
            setLoadError('')
            readyRef.current = true
            return
          }
          setSlug(wanted)
          const loadedScene = await loadScene(wanted)
          if (stopped || seq !== loadSeqRef.current) return
          sceneRef.current.slug = wanted
          sceneRef.current.loaded = true
          savedVersionRef.current = versionOf(loadedScene.elements)
          setSlug(wanted)
          setBody(loadedScene)
          setStatus('saved')
          setProblem('')
          setLoadError('')
          readyRef.current = true
        } catch (error) {
          if (stopped || seq !== loadSeqRef.current) return
          // Never turn a failed read into an empty draft under an existing
          // slug: the next stroke would overwrite the unread scene. Leave the
          // canvas on an error state until a retry succeeds.
          const message = error instanceof Error ? error.message : String(error)
          dirtyRef.current = false
          savedVersionRef.current = null
          sceneRef.current.loaded = false
          setBody(null)
          setStatus('idle')
          setProblem(`${t('load.failed')}: ${message}`)
          setLoadError(message)
          readyRef.current = false
        }
      })()
      return () => {
        stopped = true
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [sessionId, loadAttempt])

    const performSave = useCallback(async () => {
      const api = apiRef.current
      if (api === null || api === undefined || library === null) return true
      const elements = api.getSceneElements()
      const version = versionOf(elements)
      if (version === savedVersionRef.current) {
        // The change was viewport/selection only; nothing to persist.
        dirtyRef.current = false
        setStatus('saved')
        return true
      }
      savingRef.current = true
      setStatus('saving')
      try {
        const scene = JSON.parse(library.serializeAsJSON(elements, api.getAppState(), api.getFiles(), 'local'))
        const written = await postJson('/save', {
          session: sessionId,
          slug: sceneRef.current.slug,
          name: sceneRef.current.slug,
          source: 'editor',
          scene,
        })
        savedVersionRef.current = version
        if (Number.isFinite(written?.revision)) {
          sceneRef.current.revision = Math.max(sceneRef.current.revision, written.revision)
        }
        if (typeof written?.slug === 'string' && written.slug !== '') sceneRef.current.slug = written.slug
        sceneRef.current.loaded = true
        // A newer edit may have landed while this save was in flight: only
        // mark the tab clean when the canvas still holds the saved version.
        const currentApi = apiRef.current
        const currentVersion = currentApi === null || currentApi === undefined
          ? version
          : versionOf(currentApi.getSceneElements())
        if (currentVersion === version) {
          dirtyRef.current = false
          setStatus('saved')
        } else {
          dirtyRef.current = true
          setStatus('dirty')
        }
        setConflict(false)
        setProblem('')
        refreshList()
        return true
      } catch (error) {
        setStatus('failed')
        setProblem(`${t('save.failed')}: ${error instanceof Error ? error.message : String(error)}`)
        return false
      } finally {
        savingRef.current = false
      }
    }, [sessionId, library, refreshList, t])

    // Saves run one after another; a newer edit while one is in flight queues
    // the next save instead of racing it or dropping the tail.
    const save = useCallback(() => {
      const run = saveChainRef.current.then(() => performSave())
      saveChainRef.current = run.catch(() => false)
      return run
    }, [performSave])

    const flushSave = useCallback(async () => {
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
      if (dirtyRef.current !== true) return true
      let ok = await save()
      // The user kept drawing while the save was in flight: flush once more.
      if (timerRef.current === null && dirtyRef.current === true) ok = await save()
      return ok === true && dirtyRef.current !== true
    }, [save])

    useEffect(() => {
      saveRef.current = save
    }, [save])

    const schedule = useCallback(() => {
      dirtyRef.current = true
      setStatus('dirty')
      if (timerRef.current !== null) clearTimeout(timerRef.current)
      timerRef.current = setTimeout(() => {
        timerRef.current = null
        save()
      }, 700)
    }, [save])

    // Flush on unmount so a tab switch never loses the last stroke. The effect
    // keeps no `save` dependency: re-running it every render used to trigger a
    // save on each re-render while unsaved work was present.
    useEffect(() => () => {
      if (timerRef.current !== null) clearTimeout(timerRef.current)
      if (dirtyRef.current === true) saveRef.current?.()
    }, [])

    // A new document (scene switch, first load) is the baseline the autosave
    // compares against.
    useEffect(() => {
      if (body !== null) savedVersionRef.current = versionOf(body.elements)
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [body])

    // Tell the host which scene this tab is showing: `excalidraw_current` and
    // the agent's answers about "my canvas" read this report, so they never
    // have to guess from file timestamps.
    useEffect(() => {
      if (body === null || sessionId === undefined || tab?.visible === false) return
      postJson('/active', { session: sessionId, slug: body.slug, name: body.slug }).catch(() => {})
    }, [body, sessionId, tab?.visible])

    // Learn the pointer that was already on disk at mount right away, so a
    // focus written just after mounting is not mistaken for history by the
    // first 1.5 s poll. A failure lets the poll establish the baseline instead.
    useEffect(() => {
      let stopped = false
      ;(async () => {
        try {
          const snapshot = await getJson('/rev', { session: sessionId })
          if (stopped || lastFocusRef.current !== undefined) return
          const focus = snapshot?.focus
          lastFocusRef.current = focus !== null && typeof focus === 'object' && Number.isFinite(focus.at) ? focus.at : null
        } catch {
          /* the poll establishes the baseline on its first tick */
        }
      })()
      return () => {
        stopped = true
      }
    }, [sessionId])

    // Poll the store revision: a host write (an agent tool, another editor)
    // reloads the canvas unless the user has unsaved work, which raises a
    // banner instead. A revision whose document is identical to ours is only
    // adopted — never re-applied. The same poll also listens to the durable
    // focus pointer so an agent's open/refresh/import reaches an editor that is
    // already mounted.
    useEffect(() => {
      let stopped = false
      let timer = null
      let interval = 1500
      const tick = async () => {
        if (stopped) return
        if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
          timer = setTimeout(tick, interval)
          return
        }
        try {
          const snapshot = await getJson('/rev', { session: sessionId })
          if (stopped) return
          if (Number.isFinite(snapshot?.pollMs) && snapshot.pollMs > 0) interval = snapshot.pollMs
          const focus = snapshot?.focus
          if (focus !== null && typeof focus === 'object' && Number.isFinite(focus.at)) {
            if (lastFocusRef.current === undefined) {
              // The pointer that was already on disk when this tab mounted is
              // history; the tab's own navigation params decided its first
              // scene. Only a later pointer is a request for this editor.
              lastFocusRef.current = focus.at
            } else if (focus.at !== lastFocusRef.current && focus.sessionId === sessionId) {
              const target = typeof focus.slug === 'string' && focus.slug !== '' ? focus.slug : undefined
              if (target !== undefined && target !== sceneRef.current.slug && typeof switchRef.current === 'function') {
                lastFocusRef.current = focus.at
                await switchRef.current(target)
              } else {
                lastFocusRef.current = focus.at
              }
            }
          }
          if (stopped) return
          const revision = Number.isFinite(snapshot?.revision) ? snapshot.revision : 0
          if (readyRef.current !== true || switchingRef.current === true) {
            /* the initial load or a scene switch owns the canvas right now */
          } else if (revision > sceneRef.current.revision) {
            if (dirtyRef.current === true || savingRef.current === true || timerRef.current !== null) {
              setConflict(true)
            } else {
              try {
                const seq = loadSeqRef.current
                const next = await loadScene(sceneRef.current.slug)
                if (!stopped && seq === loadSeqRef.current && switchingRef.current !== true) {
                  const version = versionOf(next.elements)
                  const api = apiRef.current
                  if (version !== savedVersionRef.current && api !== null && api !== undefined) {
                    applyingRef.current = true
                    try {
                      api.updateScene({ elements: next.elements, commitToHistory: false })
                    } finally {
                      // Let React deliver the resulting onChange first.
                      setTimeout(() => {
                        applyingRef.current = false
                      }, 0)
                    }
                    savedVersionRef.current = version
                    dirtyRef.current = false
                    setStatus('saved')
                  }
                  if (sceneRef.current.loaded !== true) {
                    sceneRef.current.slug = next.slug
                    sceneRef.current.loaded = true
                    setSlug(next.slug)
                    setBody(next)
                  }
                  sceneRef.current.revision = Math.max(sceneRef.current.revision, revision)
                  setConflict(false)
                  refreshList()
                }
              } catch {
                sceneRef.current.revision = Math.max(sceneRef.current.revision, revision)
              }
            }
          }
        } catch {
          /* a poll failure is not an error the user must see */
        }
        if (!stopped) timer = setTimeout(tick, interval)
      }
      timer = setTimeout(tick, interval)
      return () => {
        stopped = true
        if (timer !== null) clearTimeout(timer)
      }
    }, [sessionId, loadScene, refreshList])

    const switchTo = useCallback(async (next) => {
      const target = textOf(next)
      if (target === '') return false
      if (dirtyRef.current === true) {
        // Never abandon unsaved strokes on a switch: flush first, and stay on
        // the current scene when that save fails.
        const saved = await flushSave()
        if (saved !== true) return false
      }
      if (target === sceneRef.current.slug && sceneRef.current.loaded === true) return true
      const seq = ++loadSeqRef.current
      switchingRef.current = true
      setStatus('loading')
      setConflict(false)
      setLoadError('')
      try {
        const loadedScene = await loadScene(target)
        if (seq !== loadSeqRef.current || aliveRef.current !== true) return false
        sceneRef.current.slug = target
        sceneRef.current.loaded = true
        savedVersionRef.current = versionOf(loadedScene.elements)
        setSlug(target)
        setBody(loadedScene)
        setStatus('saved')
        setProblem('')
        setLoadError('')
        refreshList()
        return true
      } catch (error) {
        if (seq === loadSeqRef.current && aliveRef.current === true) {
          // A missing or unreadable scene keeps the current canvas intact and
          // explains itself; it must not silently become an empty document
          // that the next stroke would save under the missing scene's name.
          const message = error instanceof Error ? error.message : String(error)
          setProblem(`${t('load.failed')}: ${message}`)
          if (apiRef.current === null || apiRef.current === undefined) {
            setStatus('idle')
            setBody(null)
            setLoadError(message)
          } else {
            setStatus('saved')
          }
        }
        return false
      } finally {
        if (seq === loadSeqRef.current) switchingRef.current = false
      }
    }, [loadScene, flushSave, refreshList, t])

    useEffect(() => {
      switchRef.current = switchTo
    }, [switchTo])

    // A later navigation of the same tab (openTab on an already-open page, or
    // an agent's excalidraw_open) carries a new slug in its params. Follow it.
    useEffect(() => {
      if (navRevision === navRevisionRef.current) return
      navRevisionRef.current = navRevision
      if (requestedSlug !== undefined) switchTo(requestedSlug)
    }, [navRevision, requestedSlug, switchTo])

    // Keep the active scene tab visible when the strip overflows horizontally.
    useEffect(() => {
      try {
        const active = tabsRef.current?.querySelector?.('[role="tab"][aria-selected="true"]')
        active?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
      } catch {
        /* scrolling is a progressive enhancement */
      }
    }, [slug, scenes])

    const createScene = useCallback(async () => {
      const name = textOf(draft)
      if (name === '') return
      if (dirtyRef.current === true) {
        const saved = await flushSave()
        if (saved !== true) return
      }
      // Never overwrite an existing scene that slugifies to the same name:
      // "diagram" twice becomes "diagram-2", not data loss. The server's
      // `create` flag is the race-free guard; a 409 refreshes the list and
      // tries the next free suffix.
      const baseSlug = slugify(name, 'diagram')
      let items = scenes
      let nextSlug = uniqueSlug(baseSlug, items)
      let written
      const seq = ++loadSeqRef.current
      switchingRef.current = true
      try {
        for (let attempt = 0; ; attempt += 1) {
          try {
            written = await postJson('/save', {
              session: sessionId,
              slug: nextSlug,
              name,
              create: true,
              source: 'editor',
              scene: { type: 'excalidraw', version: 2, source: 'dsh-excalidraw', elements: [], appState: {}, files: {} },
            })
            break
          } catch (error) {
            const collision = error?.status === 409 || error?.code === 'conflict'
            if (!collision || attempt >= 5) throw error
            const listed = await getJson('/scenes', { session: sessionId }).catch(() => null)
            if (Array.isArray(listed?.items)) items = listed.items
            nextSlug = uniqueSlug(baseSlug, items)
          }
        }
        if (seq !== loadSeqRef.current || aliveRef.current !== true) return
        sceneRef.current.slug = typeof written?.slug === 'string' ? written.slug : nextSlug
        sceneRef.current.loaded = true
        if (Number.isFinite(written?.revision)) sceneRef.current.revision = Math.max(sceneRef.current.revision, written.revision)
        savedVersionRef.current = versionOf([])
        setSlug(sceneRef.current.slug)
        setBody({ elements: [], appState: {}, files: {}, slug: sceneRef.current.slug })
        setStatus('saved')
        setProblem('')
        setLoadError('')
        setCreating(false)
        setDraft('')
        refreshList()
      } catch (error) {
        setProblem(`${t('save.failed')}: ${error instanceof Error ? error.message : String(error)}`)
        setStatus('failed')
      } finally {
        if (seq === loadSeqRef.current) switchingRef.current = false
      }
    }, [draft, sessionId, t, refreshList, scenes, flushSave])

    const removeScene = useCallback(async () => {
      const target = sceneRef.current.slug
      // A queued autosave must not recreate the scene we are about to delete.
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
      if (dirtyRef.current === true) {
        const saved = await flushSave()
        if (saved !== true) {
          setConfirmingDelete(false)
          return
        }
      }
      await saveChainRef.current
      dirtyRef.current = false
      setConfirmingDelete(false)
      const seq = ++loadSeqRef.current
      switchingRef.current = true
      try {
        const removed = await postJson('/delete', { session: sessionId, slug: target })
        if (Number.isFinite(removed?.revision)) sceneRef.current.revision = Math.max(sceneRef.current.revision, removed.revision)
        const listed = await getJson('/scenes', { session: sessionId })
        const items = Array.isArray(listed.items) ? listed.items : []
        if (seq !== loadSeqRef.current || aliveRef.current !== true) return
        setScenes(items)
        if (Number.isFinite(listed.revision)) sceneRef.current.revision = Math.max(sceneRef.current.revision, listed.revision)
        const nextSlug = pickInitialSlug(items, undefined)
        if (nextSlug !== undefined) {
          const loadedScene = await loadScene(nextSlug)
          if (seq !== loadSeqRef.current || aliveRef.current !== true) return
          sceneRef.current.slug = nextSlug
          sceneRef.current.loaded = true
          setSlug(nextSlug)
          setBody(loadedScene)
        } else {
          // Nothing left: fall back to the default empty scene. It only reaches
          // the disk once the user draws.
          sceneRef.current.slug = 'architecture'
          sceneRef.current.loaded = false
          setSlug('architecture')
          savedVersionRef.current = versionOf([])
          setBody({ elements: [], appState: {}, files: {}, slug: 'architecture' })
        }
        setStatus('saved')
        setProblem('')
      } catch (error) {
        setStatus('failed')
        setProblem(`${t('delete.failed')}: ${error instanceof Error ? error.message : String(error)}`)
      } finally {
        if (seq === loadSeqRef.current) switchingRef.current = false
      }
    }, [sessionId, loadScene, t, flushSave])

    const onReload = useCallback(async () => {
      try {
        const loadedScene = await loadScene(sceneRef.current.slug)
        const api = apiRef.current
        applyingRef.current = true
        try {
          if (api !== undefined && api !== null) {
            api.updateScene({ elements: loadedScene.elements, commitToHistory: false })
          }
        } finally {
          setTimeout(() => {
            applyingRef.current = false
          }, 0)
        }
        savedVersionRef.current = versionOf(loadedScene.elements)
        dirtyRef.current = false
        setConflict(false)
        setStatus('saved')
        setProblem('')
      } catch (error) {
        setProblem(`${t('load.failed')}: ${error instanceof Error ? error.message : String(error)}`)
      }
    }, [loadScene, t])

    // The scene switcher is a real tab strip: one capsule per saved scene,
    // plus a draft capsule only while the workspace has no saved scene yet.
    const tabs = scenes.length > 0 ? scenes : [{ slug, name: slug, draft: true }]

    const statusText = status === 'saving'
      ? t('saving')
      : status === 'dirty'
        ? t('dirty')
        : status === 'failed'
          ? t('failed')
          : ''

    const languageOptions = EDITOR_LANGUAGES.map((entry) => h('option', {
      key: entry.id,
      value: entry.id,
      title: typeof entry.label === 'string' ? entry.label : t(entry.key),
    }, typeof entry.short === 'string' ? entry.short : t(entry.shortKey)))

    // A compact select dressed as a DSH header control: no native chrome, a
    // chevron from our own sheet, 28px tall, radius from the theme.
    const field = (className, title, value, onChange, options) => h('span', { className: `dsh-exc-field ${className}`, title },
      h('select', {
        className: 'dsh-exc-select',
        value,
        'aria-label': title,
        onChange,
      }, options),
      h('span', { className: 'dsh-exc-chevron', 'aria-hidden': 'true' }, chevronIcon()),
    )

    // The colour is applied to the live canvas and remembered per device; the
    // scene keeps it too, because the editor autosaves `viewBackgroundColor`
    // with the document. `auto` gives the theme behaviour back.
    const chooseBackground = (next) => {
      const choice = presetById(next).id
      const colour = backgroundFor(choice, dark, body?.appState?.viewBackgroundColor)
      setBackground(choice)
      writeBackgroundChoice(choice)
      const api = apiRef.current
      if (api !== null && typeof api.updateScene === 'function') {
        try {
          api.updateScene({ appState: { viewBackgroundColor: colour } })
        } catch {
          /* not mounted yet: initialData already carries the colour */
        }
      }
    }

    // Flip the host's prompt section. The host applies it immediately and
    // persists it in the background; a failed write reverts the switch.
    const toggleReadable = () => {
      const next = readable !== true
      setReadable(next)
      postJson('/prompt', { enabled: next }).catch(() => setReadable(!next))
    }

    // Saved scenes are visible tabs, not a dropdown: one capsule per scene,
    // horizontally scrollable when the sidebar is narrow. A workspace with no
    // saved scene shows a single "New scene" capsule for its unsaved draft.
    const sceneTabs = h('div', {
      className: 'dsh-exc-tabs',
      role: 'tablist',
      'aria-label': t('scene.label'),
      ref: tabsRef,
      onKeyDown: (event) => {
        if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'Home' && event.key !== 'End') return
        const container = event.currentTarget
        if (typeof container.querySelectorAll !== 'function') return
        const buttons = Array.from(container.querySelectorAll('[data-scene-slug]'))
        const index = buttons.indexOf(event.target)
        if (index < 0 || buttons.length === 0) return
        event.preventDefault()
        const nextIndex = event.key === 'ArrowLeft'
          ? (index - 1 + buttons.length) % buttons.length
          : event.key === 'ArrowRight'
            ? (index + 1) % buttons.length
            : event.key === 'Home' ? 0 : buttons.length - 1
        buttons[nextIndex].focus?.()
        buttons[nextIndex].click?.()
      },
    }, tabs.map((entry) => {
      const active = entry.slug === slug
      const draftTab = entry.draft === true
      const label = draftTab ? t('scene.draft') : (entry.name ?? entry.slug)
      return h('button', {
        type: 'button',
        key: entry.slug,
        role: 'tab',
        'aria-selected': active ? 'true' : 'false',
        tabIndex: active ? 0 : -1,
        className: `dsh-exc-tab${active ? ' is-active' : ''}${draftTab ? ' is-draft' : ''}`,
        title: draftTab ? label : `${label} · ${entry.slug}`,
        'data-scene-slug': entry.slug,
        onClick: draftTab ? undefined : () => { switchTo(entry.slug) },
      }, h('span', { className: 'dsh-exc-tab-label' }, label))
    }))

    const bar = confirmingDelete
      ? h('div', { className: 'dsh-exc-bar dsh-exc-confirm', role: 'alertdialog', 'aria-label': t('delete.ask') },
          h('span', { className: 'dsh-exc-confirm-text' }, `${t('delete.ask')} “${slug}”`),
          h('button', { type: 'button', className: 'dsh-exc-text dsh-exc-danger', onClick: removeScene }, t('delete')),
          h('button', { type: 'button', className: 'dsh-exc-text dsh-exc-quiet', onClick: () => setConfirmingDelete(false) }, t('cancel')),
        )
      : h('div', { className: 'dsh-exc-bar' },
        // New scene first: it is the most reached-for action in the tab.
        creating
          ? null
          : h('button', {
              type: 'button',
              className: 'dsh-exc-icon',
              onClick: () => setCreating(true),
              title: t('new'),
              'aria-label': t('new'),
            }, plusIcon()),
        creating
          ? h('span', { className: 'dsh-exc-create' },
              h('input', {
                className: 'dsh-exc-input',
                value: draft,
                placeholder: t('new.name'),
                'aria-label': t('new.name'),
                autoFocus: true,
                onChange: (event) => setDraft(event.target.value),
                onKeyDown: (event) => {
                  if (event.key === 'Enter') createScene()
                  if (event.key === 'Escape') { setCreating(false); setDraft('') }
                },
              }),
              h('button', { type: 'button', className: 'dsh-exc-text', onClick: createScene }, t('create')),
              h('button', { type: 'button', className: 'dsh-exc-text dsh-exc-quiet', onClick: () => { setCreating(false); setDraft('') } }, t('cancel')),
            )
          : sceneTabs,
        statusText === ''
          ? null
          : h('span', {
              className: `dsh-exc-status dsh-exc-status-${status}`,
              role: 'status',
              'aria-live': 'polite',
            }, statusText),
        // "DSH readable": whether the agent's system prompt is told about this
        // canvas. Sits in the top-right cluster, next to the language chooser.
        h('label', { className: 'dsh-exc-switch', title: t('readable.hint') },
          h('input', {
            type: 'checkbox',
            className: 'dsh-exc-switch-input',
            checked: readable,
            onChange: toggleReadable,
            role: 'switch',
            'aria-label': t('readable.label'),
            'aria-checked': readable === true ? 'true' : 'false',
            'data-testid': 'dsh-exc-readable',
          }),
          h('span', { className: 'dsh-exc-switch-track', 'aria-hidden': 'true' }),
          h('span', { className: 'dsh-exc-switch-text' }, t('readable.label')),
        ),
        field('dsh-exc-lang', t('lang.label'), language, (event) => {
          const next = event.target.value
          setLanguage(next)
          writeLanguageChoice(next)
        }, languageOptions),
        h('button', {
          type: 'button',
          className: 'dsh-exc-icon dsh-exc-icon-danger',
          onClick: () => setConfirmingDelete(true),
          title: t('delete'),
          'aria-label': t('delete'),
        }, trashIcon()),
      )

    const banner = conflict
      ? h('div', { className: 'dsh-exc-banner', role: 'alert' },
          h('span', null, t('reload.banner')),
          h('button', { type: 'button', className: 'dsh-exc-button', onClick: onReload }, t('reload.action')),
        )
      : null

    const canvas = h(ExcalidrawSurface, {
      library,
      loaded,
      body,
      dark,
      editorLanguage,
      background,
      chooseBackground,
      t,
      apiRef,
      remountKey: body === null ? 'loading' : body.slug,
      loadError,
      report,
      onChange: (elements) => {
        // Ignore the echo of a host write, and the pan/zoom/selection
        // changes Excalidraw reports as app state: only real document
        // changes are worth persisting.
        if (applyingRef.current === true) return
        if (versionOf(elements) === savedVersionRef.current) return
        schedule()
      },
    })

    return h('div', {
      className: 'dsh-exc-root',
      // Tells the browser to draw native widgets (notably the open <select>
      // popup and its scrollbar) in the app's colour scheme.
      'data-app-theme': dark ? 'dark' : 'light',
    },
      bar,
      problem === '' ? null : h('div', { className: 'dsh-exc-problem', role: 'alert' },
        h('span', { className: 'dsh-exc-problem-text' }, problem),
        loadError === '' ? null : h('button', {
          type: 'button',
          className: 'dsh-exc-button',
          onClick: () => setLoadAttempt((attempt) => attempt + 1),
        }, t('retry')),
      ),
      banner,
      canvas,
    )
  }

  /**
   * The tab body: a `dsh-resource://file/...` navigation is a workspace file
   * opened from DSH's file tree and gets the file-backed editor; any other
   * navigation is the Excalidraw scene-library page.
   */
  function EditorBody(props) {
    const tab = typeof props.useTabInfo === 'function' ? props.useTabInfo().tab : undefined
    const resource = fileResourceOfTab(tab)
    if (resource !== undefined) {
      return h(FileEditor, { ...props, key: `file:${resource.sessionId ?? ''}:${resource.path}`, filePath: resource.path, resourceSessionId: resource.sessionId })
    }
    return h(LibraryEditor, props)
  }

  /**
   * Editor for one `.excalidraw` file in the workspace, opened from the file
   * tree. The file on disk stays the source of truth: loading reads it, the
   * debounced autosave writes back with the last ETag as its base, and a
   * mismatch raises the reload banner instead of overwriting external work.
   */
  function FileEditor(props) {
    useEffect(() => styleElement(css), [])
    const sessionId = props.sessionId
    // The resource address names the session whose workspace resolves the
    // file; it is authoritative for /file (tabs, links and cross-session
    // references), while diagnostics/active reports belong to the owning tab.
    const fileSessionId = props.resourceSessionId ?? sessionId
    const filePath = props.filePath
    const fileName = basenameOfFile(filePath)
    const tab = typeof props.useTabInfo === 'function' ? props.useTabInfo().tab : undefined
    const report = (stage, detail) => sendReport(stage, detail, sessionId)
    const loaded = useMemo(() => {
      try {
        return { api: load(), error: null }
      } catch (error) {
        try {
          console.error('[dsh-excalidraw] the Excalidraw bundle failed to initialise', error)
        } catch {
          /* logging must not throw */
        }
        return { api: null, error }
      }
    }, [])
    const library = loaded.api
    const theme = typeof props.useTheme === 'function' ? props.useTheme((value) => value) : undefined
    const dark = isDarkTheme(theme)
    const localeSnapshot = typeof props.useLocale === 'function' ? props.useLocale((value) => value) : undefined
    const [language, setLanguage] = useState(readLanguageChoice)
    const [background, setBackground] = useState(readBackgroundChoice)
    const [readable, setReadable] = useState(false)
    useEffect(() => {
      report('mounted', { library: library !== null, file: true, theme: dark ? 'dark' : 'light' })
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])
    useEffect(() => {
      let live = true
      getJson('/prompt')
        .then((value) => {
          if (live === true && typeof value?.enabled === 'boolean') setReadable(value.enabled)
        })
        .catch(() => {
          /* an older host has no switch: keep the default */
        })
      return () => {
        live = false
      }
    }, [])
    const dshLocale = pickLocaleId(localeSnapshot)
      ?? (typeof document !== 'undefined' ? document.documentElement?.lang : undefined)
    const editorLanguage = resolveLanguage(language, dshLocale)
    const t = (key) => {
      if (language !== 'auto' || typeof props.t !== 'function') {
        const dict = dictFor(editorLanguage)
        const local = dict[key]
        if (typeof local === 'string') return local
      }
      return typeof props.t === 'function' ? props.t(key) : key
    }

    const [body, setBody] = useState(null)
    const [status, setStatus] = useState('loading')
    const [problem, setProblem] = useState('')
    const [conflict, setConflict] = useState(false)
    const [loadError, setLoadError] = useState('')
    const [loadAttempt, setLoadAttempt] = useState(0)
    const [reloadSeq, setReloadSeq] = useState(0)
    const apiRef = useRef(null)
    const aliveRef = useRef(true)
    const fileRef = useRef({ etag: '', savedVersion: null, dirty: false, saving: false, timer: null, generation: 0 })
    const saveRef = useRef(null)
    const saveChainRef = useRef(Promise.resolve(true))
    const versionOf = (elements) => {
      try {
        if (library !== null && typeof library.getSceneVersion === 'function') return library.getSceneVersion(elements)
      } catch {
        /* fall through to the cheap signature */
      }
      return Array.isArray(elements) ? elements.length : 0
    }
    useEffect(() => {
      aliveRef.current = true
      return () => {
        aliveRef.current = false
      }
    }, [])

    // Apply a document fetched from disk and make it the clean baseline.
    // Excalidraw's updateScene only replaces elements (not embedded files or
    // appState), so a document adopted after mount remounts the editor with
    // the full initialData and starts from a clean history.
    const adoptDocument = useCallback((scene) => {
      const doc = normalizeDocument(scene)
      const version = versionOf(doc.elements)
      fileRef.current.savedVersion = version
      setBody({ ...doc, slug: filePath })
      if (apiRef.current !== null && apiRef.current !== undefined) {
        apiRef.current = null
        setReloadSeq((value) => value + 1)
      }
      return version
    }, [filePath])

    useEffect(() => {
      let stopped = false
      ;(async () => {
        setStatus('loading')
        setProblem('')
        setLoadError('')
        try {
          const stored = await getJson('/file', { session: fileSessionId, path: filePath })
          if (stopped) return
          fileRef.current.etag = typeof stored.etag === 'string' ? stored.etag : ''
          fileRef.current.dirty = false
          adoptDocument(stored.scene)
          setStatus('saved')
          setProblem('')
          setLoadError('')
        } catch (error) {
          if (stopped) return
          const message = error instanceof Error ? error.message : String(error)
          fileRef.current.dirty = false
          setStatus('failed')
          setProblem(`${t('load.failed')}: ${message}`)
          setLoadError(message)
        }
      })()
      return () => {
        stopped = true
        if (fileRef.current.timer !== null) {
          clearTimeout(fileRef.current.timer)
          fileRef.current.timer = null
        }
        if (fileRef.current.dirty === true) saveRef.current?.()
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [fileSessionId, filePath, loadAttempt])

    // Report the workspace file this tab shows, so `excalidraw_current` reads
    // the file the user is looking at instead of the last stored scene. A
    // hidden retained tab stays silent until it is visible again.
    useEffect(() => {
      if (body === null || sessionId === undefined || tab?.visible === false) return
      const stem = fileName.replace(/\.excalidraw(?:\.json)?$/i, '')
      postJson('/active', { session: sessionId, slug: stem, name: fileName, file: filePath, fileSessionId }).catch(() => {})
    }, [body, sessionId, filePath, fileName, fileSessionId, tab?.visible])

    const performSave = useCallback(async () => {
      const api = apiRef.current
      if (api === null || api === undefined || library === null) return true
      const elements = api.getSceneElements()
      const version = versionOf(elements)
      if (version === fileRef.current.savedVersion) {
        fileRef.current.dirty = false
        if (aliveRef.current) setStatus('saved')
        return true
      }
      fileRef.current.saving = true
      if (aliveRef.current) setStatus('saving')
      try {
        const scene = JSON.parse(library.serializeAsJSON(elements, api.getAppState(), api.getFiles(), 'local'))
        const written = await postJson('/file', {
          session: fileSessionId,
          path: filePath,
          base: fileRef.current.etag,
          scene,
        })
        fileRef.current.savedVersion = version
        if (typeof written?.etag === 'string') fileRef.current.etag = written.etag
        const currentApi = apiRef.current
        const currentVersion = currentApi === null || currentApi === undefined ? version : versionOf(currentApi.getSceneElements())
        if (currentVersion !== version) {
          fileRef.current.dirty = true
          if (aliveRef.current) setStatus('dirty')
        } else {
          fileRef.current.dirty = false
          if (aliveRef.current) setStatus('saved')
        }
        if (aliveRef.current) {
          setConflict(false)
          setProblem('')
        }
        return true
      } catch (error) {
        fileRef.current.dirty = true
        if (aliveRef.current) {
          if (error?.status === 409 || error?.code === 'conflict') {
            // Someone else changed the file: keep the edits on screen and let
            // the banner reload (or the next save retry) instead of clobbering.
            setConflict(true)
            setStatus('dirty')
            setProblem('')
          } else {
            setStatus('failed')
            setProblem(`${t('save.failed')}: ${error instanceof Error ? error.message : String(error)}`)
          }
        }
        return false
      } finally {
        fileRef.current.saving = false
      }
    }, [fileSessionId, filePath, library, t])

    const saveFile = useCallback(() => {
      const run = saveChainRef.current.then(() => performSave())
      saveChainRef.current = run.catch(() => false)
      return run
    }, [performSave])

    useEffect(() => {
      saveRef.current = saveFile
    }, [saveFile])

    const handleChange = useCallback((elements) => {
      if (versionOf(elements) === fileRef.current.savedVersion) return
      fileRef.current.dirty = true
      fileRef.current.generation += 1
      setStatus('dirty')
      if (fileRef.current.timer !== null) clearTimeout(fileRef.current.timer)
      fileRef.current.timer = setTimeout(() => {
        fileRef.current.timer = null
        saveRef.current?.()
      }, 700)
    }, [])

    // Watch the file's ETag: an external edit reloads silently while this tab
    // is clean, and raises the reload banner while unsaved edits exist.
    useEffect(() => {
      let stopped = false
      let timer = null
      const tick = async () => {
        if (stopped) return
        if (typeof document !== 'undefined' && document.visibilityState !== 'visible') {
          timer = setTimeout(tick, 2000)
          return
        }
        if (fileRef.current.etag === '') {
          // Never loaded (the error banner owns recovery); polling a file this
          // tab has no baseline for could silently mount a document underneath
          // the error state.
          timer = setTimeout(tick, 2000)
          return
        }
        try {
          const meta = await getJson('/file', { session: fileSessionId, path: filePath, meta: '1' })
          if (!stopped && typeof meta?.etag === 'string' && meta.etag !== fileRef.current.etag) {
            if (fileRef.current.dirty === true || fileRef.current.saving === true || fileRef.current.timer !== null) {
              setConflict(true)
            } else {
              const generation = fileRef.current.generation
              const stored = await getJson('/file', { session: fileSessionId, path: filePath })
              const edited = fileRef.current.dirty === true || fileRef.current.saving === true
                || fileRef.current.timer !== null || fileRef.current.generation !== generation
              if (!stopped && edited) {
                // A stroke landed while the clean reload was in flight: keep it
                // and ask before replacing the canvas with the external bytes.
                setConflict(true)
              } else if (!stopped) {
                fileRef.current.etag = typeof stored.etag === 'string' ? stored.etag : ''
                adoptDocument(stored.scene)
                fileRef.current.dirty = false
                setConflict(false)
                setStatus('saved')
              }
            }
          }
        } catch {
          /* transient poll failures are silent */
        }
        if (!stopped) timer = setTimeout(tick, 2000)
      }
      timer = setTimeout(tick, 2000)
      return () => {
        stopped = true
        if (timer !== null) clearTimeout(timer)
      }
    }, [fileSessionId, filePath, adoptDocument])

    const onReload = useCallback(async () => {
      try {
        if (fileRef.current.timer !== null) {
          clearTimeout(fileRef.current.timer)
          fileRef.current.timer = null
        }
        await saveChainRef.current
        const stored = await getJson('/file', { session: fileSessionId, path: filePath })
        fileRef.current.etag = typeof stored.etag === 'string' ? stored.etag : ''
        adoptDocument(stored.scene)
        fileRef.current.dirty = false
        setConflict(false)
        setStatus('saved')
        setProblem('')
        setLoadError('')
      } catch (error) {
        setProblem(`${t('load.failed')}: ${error instanceof Error ? error.message : String(error)}`)
      }
    }, [fileSessionId, filePath, adoptDocument, t])

    const chooseBackground = (next) => {
      const choice = presetById(next).id
      const colour = backgroundFor(choice, dark, body?.appState?.viewBackgroundColor)
      setBackground(choice)
      writeBackgroundChoice(choice)
      const api = apiRef.current
      if (api !== null && typeof api.updateScene === 'function') {
        try {
          api.updateScene({ appState: { viewBackgroundColor: colour } })
        } catch {
          /* not mounted yet: initialData already carries the colour */
        }
      }
    }

    const toggleReadable = () => {
      const next = readable !== true
      setReadable(next)
      postJson('/prompt', { enabled: next }).catch(() => setReadable(!next))
    }

    const statusText = status === 'saving'
      ? t('saving')
      : status === 'dirty'
        ? t('dirty')
        : status === 'failed'
          ? t('failed')
          : ''

    const languageOptions = EDITOR_LANGUAGES.map((entry) => h('option', {
      key: entry.id,
      value: entry.id,
      title: typeof entry.label === 'string' ? entry.label : t(entry.key),
    }, typeof entry.short === 'string' ? entry.short : t(entry.shortKey)))
    const field = (className, title, value, onChange, options) => h('span', { className: `dsh-exc-field ${className}`, title },
      h('select', {
        className: 'dsh-exc-select',
        value,
        'aria-label': title,
        onChange,
      }, options),
      h('span', { className: 'dsh-exc-chevron', 'aria-hidden': 'true' }, chevronIcon()),
    )

    const bar = h('div', { className: 'dsh-exc-bar' },
      h('span', { className: 'dsh-exc-filechip', title: `${t('file.mode')} · ${filePath}` }, fileName),
      h('span', { className: 'dsh-exc-spacer' }),
      statusText === ''
        ? null
        : h('span', {
            className: `dsh-exc-status dsh-exc-status-${status}`,
            role: 'status',
            'aria-live': 'polite',
          }, statusText),
      h('label', { className: 'dsh-exc-switch', title: t('readable.hint') },
        h('input', {
          type: 'checkbox',
          className: 'dsh-exc-switch-input',
          checked: readable,
          onChange: toggleReadable,
          role: 'switch',
          'aria-label': t('readable.label'),
          'aria-checked': readable === true ? 'true' : 'false',
          'data-testid': 'dsh-exc-readable',
        }),
        h('span', { className: 'dsh-exc-switch-track', 'aria-hidden': 'true' }),
        h('span', { className: 'dsh-exc-switch-text' }, t('readable.label')),
      ),
      field('dsh-exc-lang', t('lang.label'), language, (event) => {
        const next = event.target.value
        setLanguage(next)
        writeLanguageChoice(next)
      }, languageOptions),
    )

    const banner = conflict
      ? h('div', { className: 'dsh-exc-banner', role: 'alert' },
          h('span', null, t('file.changed')),
          h('button', { type: 'button', className: 'dsh-exc-button', onClick: onReload }, t('file.reload')),
        )
      : null

    const canvas = h(ExcalidrawSurface, {
      library,
      loaded,
      body,
      dark,
      editorLanguage,
      background,
      chooseBackground,
      t,
      apiRef,
      remountKey: `file:${filePath}:${reloadSeq}`,
      loadError,
      report,
      onChange: handleChange,
    })

    return h('div', {
      className: 'dsh-exc-root',
      'data-app-theme': dark ? 'dark' : 'light',
      'data-file-mode': 'true',
    },
      bar,
      problem === '' ? null : h('div', { className: 'dsh-exc-problem', role: 'alert' },
        h('span', { className: 'dsh-exc-problem-text' }, problem),
        loadError === '' ? null : h('button', {
          type: 'button',
          className: 'dsh-exc-button',
          onClick: () => setLoadAttempt((attempt) => attempt + 1),
        }, t('retry')),
      ),
      banner,
      canvas,
    )
  }

  return {
    /** Test seam: pure language and background helpers, exercised from Node. */
    __test: {
      EDITOR_LANGUAGES,
      LANGUAGE_STORAGE_KEY,
      BACKGROUND_PRESETS,
      BACKGROUND_STORAGE_KEY,
      backgroundFor,
      presetById,
      resolveLanguage,
      dictFor,
      DICT,
      pickInitialSlug,
      uniqueSlug,
      filePathOfAddress,
      filePathOfTab,
      fileResourceOfAddress,
      fileResourceOfTab,
      basenameOfFile,
    },
    apply(ctx) {
      // The editor resolves its relative font URLs against this base.
      try {
        window.EXCALIDRAW_ASSET_PATH = EDITOR_ASSET_BASE
      } catch {
        /* no window: nothing to configure */
      }
      // The exported plugin names these services in `inject`, so they are ready
      // here; reading them through `get` keeps this half inert (rather than
      // throwing) in a host that mounts the plugin without declaring them.
      const read = (name) => (typeof ctx.get === 'function' ? ctx.get(name) : ctx[name])
      const slots = read('slots')
      const locale = read('locale')
      const tabTypes = read('sidebarRightTabs')
      const status = {
        slots: typeof slots?.register === 'function' && typeof slots?.inject === 'function',
        locale: typeof locale?.register === 'function' && typeof locale?.bind === 'function',
        tabTypes: typeof tabTypes?.register === 'function',
      }
      sendReport('apply', status)
      if (!status.slots || !status.locale || !status.tabTypes) {
        sendReport('register-skip', status)
        return
      }
      const fail = (step, error) => {
        sendReport('register-error', `${step}: ${error?.stack ?? error}`)
        try {
          console.error(`[dsh-excalidraw] ${step} registration failed`, error)
        } catch {
          /* logging must not throw */
        }
      }
      const dicts = {}
      for (const [code, entries] of Object.entries(DICT)) dicts[code] = entries
      try {
        ctx.effect(() => locale.register(EDITOR_NS, dicts), 'dsh-excalidraw: editor dictionaries')
        status.localeRegistered = true
      } catch (error) {
        fail('locale', error)
      }
      const t = locale.bind(EDITOR_NS)
      const themeService = read('theme')
      const themeFace = {
        getSnapshot: () => {
          try {
            return themeService?.getTheme?.()
          } catch {
            return undefined
          }
        },
        subscribe: (listener) => {
          try {
            return ctx.on?.('theme/change', listener) ?? (() => {})
          } catch {
            return () => {}
          }
        },
      }
      // The editor language choice ("自动") follows DSH's own UI language.
      const localeFace = {
        getSnapshot: () => {
          try {
            return locale.getSnapshot?.()
          } catch {
            return undefined
          }
        },
        subscribe: (listener) => {
          try {
            return locale.subscribe?.(listener) ?? (() => {})
          } catch {
            return () => {}
          }
        },
      }
      // Body and title first, so the tab type never points at a missing cell.
      try {
        ctx.effect(() => slots.inject('sidebar.right.pane.tab', () => slots.register({
          name: 'sidebar.right.pane.tab',
          key: EDITOR_TAB_ID,
          locale: EDITOR_NS,
          inject: (sessionId) => ({ sessionId, hooks: { theme: themeFace, locale: localeFace } }),
        }, EditorBody)), 'dsh-excalidraw: editor tab body')
        status.body = true
      } catch (error) {
        fail('tab body', error)
      }
      try {
        ctx.effect(() => slots.inject('sidebar.right.pane.tab.title', () => slots.register({
          name: 'sidebar.right.pane.tab.title',
          key: EDITOR_TAB_ID,
          locale: EDITOR_NS,
        }, (props) => {
          const info = typeof props.useTabInfo === 'function' ? props.useTabInfo() : undefined
          const label = info?.tab?.title ?? t('tab.title')
          return h('span', { className: 'dsh-exc-title' }, label)
        })), 'dsh-excalidraw: editor tab title')
        status.title = true
      } catch (error) {
        fail('tab title', error)
      }
      try {
        ctx.effect(() => tabTypes.register({
          id: EDITOR_TAB_ID,
          kind: EDITOR_KIND,
          keepMounted: true,
          // Claim `.excalidraw` files opened from DSH's file tree, so a saved
          // scene opens in this editor instead of as raw JSON text.
          patterns: ['*.excalidraw', '*.excalidraw.json'],
          title: (address) => {
            const file = filePathOfAddress(address)
            if (file !== undefined) {
              const name = basenameOfFile(file)
              if (name !== '') return name
            }
            return t('tab.title')
          },
          guide: [{
            id: 'board',
            order: 30,
            title: () => t('tab.title'),
            description: () => t('tab.guide'),
          }],
        }), 'dsh-excalidraw: editor tab type')
        status.type = true
      } catch (error) {
        fail('tab type', error)
      }
      sendReport('registered', status)
    },
  }
}
