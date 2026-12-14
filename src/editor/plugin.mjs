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

/** Read the slug an `openTab` call carried in its navigation params, if any. */
function slugOfTab(tab) {
  try {
    const navigation = typeof tab?.navigation?.getSnapshot === 'function'
      ? tab.navigation.getSnapshot()
      : tab?.navigation
    const value = navigation?.params?.slug
    return typeof value === 'string' && value !== '' ? value : undefined
  } catch {
    return undefined
  }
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

  async function failureMessage(response) {
    try {
      const body = await response.json()
      const message = textOf(body?.message)
      if (message !== '') return message
    } catch {
      /* not JSON */
    }
    return `HTTP ${response.status}`
  }

  async function getJson(path, params) {
    const response = await fetch(apiUrl(path, params), { headers: { accept: 'application/json' } })
    if (response.ok !== true) throw new Error(await failureMessage(response))
    return response.json()
  }

  async function postJson(path, payload) {
    const response = await fetch(apiUrl(path, {}), {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json' },
      body: JSON.stringify(payload),
    })
    if (response.ok !== true) throw new Error(await failureMessage(response))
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

  function EditorBody(props) {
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
    const initialSlug = useMemo(() => slugOfTab(tab) ?? 'architecture', [])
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

    const [slug, setSlug] = useState(initialSlug)
    const [body, setBody] = useState(null)
    const [scenes, setScenes] = useState([])
    const [status, setStatus] = useState('idle')
    const [problem, setProblem] = useState('')
    const [conflict, setConflict] = useState(false)
    const [creating, setCreating] = useState(false)
    const [confirmingDelete, setConfirmingDelete] = useState(false)
    const [draft, setDraft] = useState('')

    const apiRef = useRef(null)
    const sceneRef = useRef({ slug: initialSlug, revision: 0 })
    // Excalidraw's own scene version changes only when elements/files change —
    // not when the user pans, zooms or selects. Persisting on a version change
    // is what keeps an idle tab from writing forever.
    const savedVersionRef = useRef(null)
    const dirtyRef = useRef(false)
    const savingRef = useRef(false)
    const timerRef = useRef(null)
    // Set while `api.updateScene` applies a host write, so the onChange it emits
    // is not mistaken for a user edit (that mistaken save bumped the revision,
    // the poll reloaded it, and the two sides fed each other forever).
    const applyingRef = useRef(false)
    const pendingRef = useRef(false)
    const saveRef = useRef(null)

    const versionOf = (elements) => {
      try {
        if (library !== null && typeof library.getSceneVersion === 'function') return library.getSceneVersion(elements)
      } catch {
        /* fall through to the cheap signature */
      }
      return Array.isArray(elements) ? elements.length : 0
    }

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

    // First load: the scene named by the tab (or an empty document the first
    // edit creates).
    useEffect(() => {
      let stopped = false
      ;(async () => {
        try {
          await refreshList()
          const loadedScene = await loadScene(initialSlug)
          if (stopped) return
          savedVersionRef.current = versionOf(loadedScene.elements)
          setBody(loadedScene)
          setStatus('saved')
        } catch {
          if (stopped) return
          savedVersionRef.current = versionOf([])
          setBody({ elements: [], appState: {}, files: {}, slug: initialSlug })
          setStatus('saved')
        }
      })()
      return () => {
        stopped = true
      }
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [])

    const save = useCallback(async () => {
      const api = apiRef.current
      if (api === null || api === undefined || library === null) return
      if (savingRef.current) {
        // A newer edit landed while this save was in flight: run once more
        // after it, instead of dropping the tail of the change.
        pendingRef.current = true
        return
      }
      const elements = api.getSceneElements()
      const version = versionOf(elements)
      if (version === savedVersionRef.current) {
        // The change was viewport/selection only; nothing to persist.
        dirtyRef.current = false
        setStatus('saved')
        return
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
        dirtyRef.current = false
        setStatus('saved')
        setProblem('')
        refreshList()
      } catch (error) {
        setStatus('failed')
        setProblem(`${t('save.failed')}: ${error instanceof Error ? error.message : String(error)}`)
      } finally {
        savingRef.current = false
        if (pendingRef.current === true) {
          pendingRef.current = false
          setTimeout(() => {
            saveRef.current?.()
          }, 0)
        }
      }
    }, [sessionId, library, refreshList, t])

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
      if (body === null || sessionId === undefined) return
      postJson('/active', { session: sessionId, slug: body.slug, name: body.slug }).catch(() => {})
    }, [body, sessionId])

    // Poll the store revision: a host write (an agent tool, another editor)
    // reloads the canvas unless the user has unsaved work, which raises a
    // banner instead. A revision whose document is identical to ours is only
    // adopted — never re-applied.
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
          if (Number.isFinite(snapshot?.pollMs) && snapshot.pollMs > 0) interval = snapshot.pollMs
          const revision = Number.isFinite(snapshot?.revision) ? snapshot.revision : 0
          if (revision > sceneRef.current.revision) {
            if (dirtyRef.current === true || savingRef.current === true || timerRef.current !== null) {
              setConflict(true)
            } else {
              try {
                const next = await loadScene(sceneRef.current.slug)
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
                sceneRef.current.revision = Math.max(sceneRef.current.revision, revision)
                setConflict(false)
                refreshList()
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
      if (next === sceneRef.current.slug) return
      if (dirtyRef.current === true) await save()
      setStatus('loading')
      setConflict(false)
      try {
        const loaded = await loadScene(next)
        sceneRef.current.slug = next
        setSlug(next)
        setBody(loaded)
        setStatus('saved')
        setProblem('')
      } catch {
        sceneRef.current.slug = next
        setSlug(next)
        setBody({ elements: [], appState: {}, files: {}, slug: next })
        setStatus('dirty')
      }
    }, [loadScene, save])

    const createScene = useCallback(async () => {
      const name = textOf(draft)
      if (name === '') return
      const nextSlug = slugify(name, 'diagram')
      try {
        const written = await postJson('/save', {
          session: sessionId,
          slug: nextSlug,
          name,
          source: 'editor',
          scene: { type: 'excalidraw', version: 2, source: 'dsh-excalidraw', elements: [], appState: {}, files: {} },
        })
        sceneRef.current.slug = typeof written?.slug === 'string' ? written.slug : nextSlug
        if (Number.isFinite(written?.revision)) sceneRef.current.revision = Math.max(sceneRef.current.revision, written.revision)
        setSlug(sceneRef.current.slug)
        setBody({ elements: [], appState: {}, files: {}, slug: sceneRef.current.slug })
        setStatus('saved')
        setCreating(false)
        setDraft('')
        refreshList()
      } catch (error) {
        setProblem(`${t('save.failed')}: ${error instanceof Error ? error.message : String(error)}`)
        setStatus('failed')
      }
    }, [draft, sessionId, t, refreshList])

    const removeScene = useCallback(async () => {
      const target = sceneRef.current.slug
      // A queued autosave must not recreate the scene we are about to delete.
      if (timerRef.current !== null) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
      dirtyRef.current = false
      setConfirmingDelete(false)
      try {
        const removed = await postJson('/delete', { session: sessionId, slug: target })
        if (Number.isFinite(removed?.revision)) sceneRef.current.revision = Math.max(sceneRef.current.revision, removed.revision)
        const listed = await getJson('/scenes', { session: sessionId })
        const items = Array.isArray(listed.items) ? listed.items : []
        setScenes(items)
        if (Number.isFinite(listed.revision)) sceneRef.current.revision = Math.max(sceneRef.current.revision, listed.revision)
        const next = items[0]
        if (next !== undefined && typeof next.slug === 'string') {
          const loadedScene = await loadScene(next.slug)
          sceneRef.current.slug = next.slug
          setSlug(next.slug)
          setBody(loadedScene)
        } else {
          // Nothing left: fall back to the default empty scene. It only reaches
          // the disk once the user draws.
          sceneRef.current.slug = 'architecture'
          setSlug('architecture')
          savedVersionRef.current = versionOf([])
          setBody({ elements: [], appState: {}, files: {}, slug: 'architecture' })
        }
        setStatus('saved')
        setProblem('')
      } catch (error) {
        setStatus('failed')
        setProblem(`${t('delete.failed')}: ${error instanceof Error ? error.message : String(error)}`)
      }
    }, [sessionId, loadScene, t])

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
      } catch (error) {
        setProblem(`${t('load.failed')}: ${error instanceof Error ? error.message : String(error)}`)
      }
    }, [loadScene, t])

    const options = scenes.map((entry) => h('option', { key: entry.slug, value: entry.slug }, entry.name ?? entry.slug))
    if (options.length === 0) options.push(h('option', { key: slug, value: slug }, slug))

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

    const backgroundOptions = BACKGROUND_PRESETS.filter((preset) => typeof preset.color === 'string')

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
          : field('dsh-exc-scene', t('scene.label'), slug, (event) => { switchTo(event.target.value) }, options),
        h('span', { className: 'dsh-exc-spacer' }),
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
      ? h('div', { className: 'dsh-exc-banner' },
          h('span', null, t('reload.banner')),
          h('button', { type: 'button', className: 'dsh-exc-button', onClick: onReload }, t('reload.action')),
        )
      : null

    let canvas
    if (library === null) {
      const detail = loaded.error instanceof Error ? loaded.error.message : String(loaded.error ?? '')
      canvas = h('div', { className: 'dsh-exc-hint' }, `${t('editor.unavailable')}${detail === '' ? '' : ` ${detail}`}`)
    } else if (body === null) {
      canvas = h('div', { className: 'dsh-exc-hint' }, t('loading'))
    } else {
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
      canvas = h('div', { className: 'dsh-exc-canvas' },
        h(EditorBoundary, { label: t('editor.unavailable'), onError: (error) => report('render-error', String(error?.message ?? error)) },
          h(library.Excalidraw, {
            key: body.slug,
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
            onChange: (elements) => {
              // Ignore the echo of a host write, and the pan/zoom/selection
              // changes Excalidraw reports as app state: only real document
              // changes are worth persisting.
              if (applyingRef.current === true) return
              if (versionOf(elements) === savedVersionRef.current) return
              schedule()
            },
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

    return h('div', {
      className: 'dsh-exc-root',
      // Tells the browser to draw native widgets (notably the open <select>
      // popup and its scrollbar) in the app's colour scheme.
      'data-app-theme': dark ? 'dark' : 'light',
    },
      bar,
      problem === '' ? null : h('div', { className: 'dsh-exc-problem', role: 'alert' }, problem),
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
          title: () => t('tab.title'),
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
