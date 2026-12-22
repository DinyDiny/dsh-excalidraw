/**
 * Editor surface tests against real React 19 and jsdom, with a fake Excalidraw
 * library and an in-memory host. They cover what the registration-only client
 * tests cannot: which saved scene a fresh tab loads, clicking scene tabs,
 * navigation/focus requests, autosave ordering and the file-backed editor.
 * No network, no ~/.dsh, no real Excalidraw bundle.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createRequire } from 'node:module'
import { createEditorPlugin } from '../src/editor/plugin.mjs'

const require = createRequire(import.meta.url)

function installDom() {
  const { JSDOM } = require('jsdom')
  const dom = new JSDOM('<!doctype html><html><body><div id="root"></div></body></html>', { url: 'http://127.0.0.1:7919/' })
  // jsdom defaults to "prerender"; the real page is a visible tab so polls run.
  Object.defineProperty(dom.window.document, 'visibilityState', { value: 'visible', configurable: true })
  const keys = ['window', 'document', 'navigator', 'HTMLElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'localStorage', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame']
  const previous = {}
  for (const key of keys) {
    previous[key] = Object.getOwnPropertyDescriptor(globalThis, key)
    const value = key === 'getComputedStyle' ? dom.window.getComputedStyle.bind(dom.window)
      : key === 'requestAnimationFrame' ? (cb) => setTimeout(() => cb(Date.now()), 0)
        : key === 'cancelAnimationFrame' ? (id) => clearTimeout(id)
          : dom.window[key]
    Object.defineProperty(globalThis, key, { value, configurable: true, writable: true })
  }
  const react = require('react')
  const reactDomClient = require('react-dom/client')
  globalThis.IS_REACT_ACT_ENVIRONMENT = true
  return {
    dom, React: react, act: react.act, createRoot: reactDomClient.createRoot,
    restore() {
      for (const key of keys) {
        const descriptor = previous[key]
        if (descriptor === undefined) delete globalThis[key]
        else Object.defineProperty(globalThis, key, descriptor)
      }
      dom.window.close()
    },
  }
}

function jsonResponse(status, body, headers = {}) {
  return {
    ok: status >= 200 && status < 300,
    status,
    headers: { get: (name) => headers[String(name).toLowerCase()] ?? null },
    json: async () => body,
  }
}

/**
 * Mount the real editor plugin on fake services, a fake Excalidraw library
 * and an in-memory scene store + workspace file map.
 */
function harness(options = {}) {
  const env = installDom()
  const { React, act } = env
  const previousFetch = globalThis.fetch
  const previousActEnvironment = globalThis.IS_REACT_ACT_ENVIRONMENT
  const state = {
    revision: 100,
    scenes: new Map(),
    files: new Map(),
    activeReports: [],
    saves: [],
    saveAttempts: [],
    fileSaves: [],
    fileGets: [],
    requests: [],
    focus: options.focus ?? null,
    mounts: [],
    canvasElements: [],
    activeEditor: null,
    pollMs: options.pollMs ?? 40,
    failSceneGets: 0,
    failFileGets: 0,
    tab: options.tab ?? { id: 'tab-1', title: 'Excalidraw', contentId: 'sidebar://excalidraw', navigation: { address: 'sidebar://excalidraw', params: {}, revision: 0 } },
  }
  for (const scene of options.scenes ?? []) {
    state.scenes.set(scene.slug, { slug: scene.slug, name: scene.name ?? scene.slug, updatedAt: scene.updatedAt ?? 10, elements: scene.elements })
  }
  for (const file of options.files ?? []) state.files.set(file.path, { etag: file.etag, scene: file.scene, appState: file.appState ?? {}, files: file.files ?? {} })

  const snapshotJson = () => ({
    revision: state.revision,
    items: [...state.scenes.values()].map((scene) => ({ slug: scene.slug, name: scene.name, elements: scene.elements.length, updatedAt: scene.updatedAt })),
  })
  const parseBody = (init) => {
    try {
      return typeof init?.body === 'string' && init.body !== '' ? JSON.parse(init.body) : {}
    } catch {
      return {}
    }
  }
  globalThis.fetch = async (url, init = {}) => {
    const method = String(init.method ?? 'GET').toUpperCase()
    const parsed = new URL(url, 'http://127.0.0.1:7919')
    const path = parsed.pathname
    const body = parseBody(init)
    state.requests.push({ method, path, url: parsed, body })
    if (path === '/excalidraw/api/scenes') return jsonResponse(200, snapshotJson())
    if (path === '/excalidraw/api/scene') {
      if (state.failSceneGets > 0) {
        state.failSceneGets -= 1
        return jsonResponse(500, { error: 'internal', message: 'internal error' })
      }
      const scene = state.scenes.get(parsed.searchParams.get('slug'))
      if (scene === undefined) return jsonResponse(404, { error: 'no-scene', message: `no scene "${parsed.searchParams.get('slug')}"` })
      return jsonResponse(200, { type: 'excalidraw', version: 2, elements: scene.elements, appState: {}, files: {} })
    }
    if (path === '/excalidraw/api/rev') {
      const snapshot = { revision: state.revision, pollMs: state.pollMs }
      if (state.focus !== null) snapshot.focus = state.focus
      return jsonResponse(200, snapshot)
    }
    if (path === '/excalidraw/api/save') {
      const slug = String(body.slug)
      const elements = Array.isArray(body.scene?.elements) ? body.scene.elements : []
      state.saveAttempts.push({ slug, create: body.create === true })
      if (body.create === true && state.scenes.has(slug)) {
        return jsonResponse(409, { error: 'conflict', message: `scene "${slug}" already exists` })
      }
      state.revision += 1
      state.saves.push({ slug, name: body.name, elements })
      state.scenes.set(slug, { slug, name: body.name ?? slug, updatedAt: state.revision, elements })
      return jsonResponse(200, { ok: true, slug, file: `${slug}.excalidraw`, name: body.name ?? slug, elements: elements.length, revision: state.revision })
    }
    if (path === '/excalidraw/api/delete') {
      const slug = String(body.slug)
      state.scenes.delete(slug)
      state.revision += 1
      return jsonResponse(200, { ok: true, slug, revision: state.revision, scenes: [...state.scenes.keys()] })
    }
    if (path === '/excalidraw/api/active') {
      state.activeReports.push({ slug: body.slug, name: body.name, file: body.file, fileSessionId: body.fileSessionId, session: body.session })
      return jsonResponse(200, { ok: true })
    }
    if (path === '/excalidraw/api/prompt') return jsonResponse(200, { enabled: false })
    if (path === '/excalidraw/api/fonts') return jsonResponse(200, { extra: [] })
    if (path === '/excalidraw/api/diagnostic') return jsonResponse(200, { ok: true })
    if (path === '/excalidraw/api/file') {
      if (method === 'GET') {
        const filePath = parsed.searchParams.get('path')
        state.fileGets.push({ path: filePath, meta: parsed.searchParams.get('meta') === '1' })
        if (state.failFileGets > 0) {
          state.failFileGets -= 1
          return jsonResponse(500, { error: 'internal', message: 'internal error' })
        }
        const file = state.files.get(filePath)
        if (file === undefined) return jsonResponse(404, { error: 'no-scene', message: 'no scene file at that path' })
        const meta = { ok: true, path: filePath, file: String(filePath).split('/').pop(), etag: file.etag, updatedAt: 1, size: 10 }
        if (parsed.searchParams.get('meta') === '1') return jsonResponse(200, meta)
        return jsonResponse(200, { ...meta, scene: { type: 'excalidraw', version: 2, elements: file.scene, appState: file.appState, files: file.files } })
      }
      if (method === 'POST') {
        const file = state.files.get(body.path)
        state.fileSaves.push({ path: body.path, base: body.base, elements: body.scene?.elements ?? [], files: body.scene?.files ?? {}, appState: body.scene?.appState ?? {} })
        if (file === undefined) return jsonResponse(404, { error: 'no-scene', message: 'no scene file at that path' })
        if (body.base !== file.etag) return jsonResponse(409, { error: 'conflict', message: 'the file changed on disk since it was opened' })
        file.scene = body.scene?.elements ?? []
        file.etag = `"file-etag-${state.fileSaves.length + 1}"`
        return jsonResponse(200, { ok: true, path: body.path, etag: file.etag, updatedAt: 2, size: 10 })
      }
    }
    return jsonResponse(404, { error: 'not-found', message: `unhandled ${method} ${path}` })
  }

  let mountCounter = 0
  function FakeExcalidraw(props) {
    const id = React.useRef(null)
    if (id.current === null) {
      id.current = ++mountCounter
      state.canvasElements = props.initialData?.elements ?? []
      state.mounts.push({ mount: id.current, elements: state.canvasElements.map((element) => element.id) })
    }
    const api = React.useMemo(() => ({
      getSceneElements: () => state.canvasElements,
      getAppState: () => props.initialData?.appState ?? {},
      getFiles: () => props.initialData?.files ?? {},
      updateScene: (update) => {
        if (Array.isArray(update?.elements)) {
          state.canvasElements = update.elements
          props.onChange?.(update.elements)
        }
      },
    }), [props])
    state.activeEditor = { props, api }
    React.useEffect(() => { props.excalidrawAPI?.(api) }, [api])
    return React.createElement('div', { 'data-fake-editor': id.current, 'data-elements': state.canvasElements.map((element) => element.id).join(',') })
  }
  const library = {
    Excalidraw: FakeExcalidraw,
    getSceneVersion: (elements) => elements.length,
    serializeAsJSON: (elements, appState, files) => JSON.stringify({ type: 'excalidraw', version: 2, source: 'test', elements, appState, files }),
  }

  const plugin = createEditorPlugin(React, { css: '', load: () => library })
  const rightBar = { types: [], bodies: new Map(), titles: new Map() }
  const locale = { register: () => () => {}, bind: () => (key) => key, getSnapshot: () => ({ language: 'en' }), subscribe: () => () => {} }
  const slots = {
    inject: (name, callback) => callback(),
    register: (descriptor, component) => {
      if (descriptor.name === 'sidebar.right.pane.tab') rightBar.bodies.set(descriptor.key, component)
      else rightBar.titles.set(descriptor.key, component)
      return () => {}
    },
  }
  const ctx = {
    get: (name) => (name === 'slots' ? slots : name === 'locale' ? locale : name === 'sidebarRightTabs' ? { register: (definition) => { rightBar.types.push(definition); return () => {} } } : name === 'theme' ? { getTheme: () => ({ theme: 'light' }) } : undefined),
    effect: (fn) => { const dispose = fn(); if (typeof dispose === 'function') ctx.effects.push(dispose); return dispose },
    effects: [],
    on: () => () => {},
    logger: { warn() {} },
  }
  plugin.apply(ctx)
  const Body = rightBar.bodies.get('dsh-excalidraw/editor')

  const container = document.getElementById('root')
  const root = env.createRoot(container)
  const render = async () => {
    await act(async () => {
      root.render(React.createElement(Body, {
        sessionId: 's1',
        t: (key) => key,
        useTheme: (select) => select({ theme: 'light' }),
        useLocale: (select) => select({ language: 'en' }),
        useTabInfo: () => ({ tab: state.tab }),
      }))
    })
  }
  const flush = async (ms = 25) => {
    await act(async () => { await new Promise((resolve) => setTimeout(resolve, ms)) })
  }
  const tabs = () => [...container.querySelectorAll('[role="tab"]')].map((node) => ({ slug: node.dataset.sceneSlug, text: node.textContent, selected: node.getAttribute('aria-selected') === 'true' }))
  const text = () => container.textContent
  const clickTab = async (slug) => {
    const button = container.querySelector(`[data-scene-slug="${slug}"]`)
    assert.ok(button !== null, `tab ${slug} should exist`)
    await act(async () => { button.click() })
  }
  const buttonWithText = (label) => [...container.querySelectorAll('button')].find((node) => node.textContent === label)
  const userEdit = async (elements) => {
    await act(async () => {
      state.canvasElements = elements
      state.activeEditor?.props.onChange?.(elements)
    })
  }
  const setInput = async (input, value) => {
    await act(async () => {
      const setter = Object.getOwnPropertyDescriptor(env.dom.window.HTMLInputElement.prototype, 'value').set
      setter.call(input, value)
      input.dispatchEvent(new env.dom.window.Event('input', { bubbles: true }))
    })
  }
  return {
    env, React, act, state, root, container, render, flush, tabs, text, clickTab, buttonWithText, userEdit, setInput, Body,
    async dispose() {
      await act(async () => { root.unmount() })
      for (const dispose of ctx.effects) if (typeof dispose === 'function') dispose()
      globalThis.fetch = previousFetch
      globalThis.IS_REACT_ACT_ENVIRONMENT = previousActEnvironment
      env.restore()
    },
  }
}

test('saved scenes are real tabs, and a workspace without "architecture" opens its saved scene', async () => {
  const h = harness({ scenes: [
    { slug: 'diagram', elements: [{ id: 'd1' }], updatedAt: 20 },
    { slug: 'sketch', elements: [{ id: 's1' }], updatedAt: 30 },
  ] })
  try {
    await h.render()
    await h.flush(30)
    // Newest saved scene is on the canvas; no phantom "architecture" draft.
    assert.deepEqual(h.state.mounts, [{ mount: 1, elements: ['s1'] }])
    assert.deepEqual(h.tabs(), [
      { slug: 'diagram', text: 'diagram', selected: false },
      { slug: 'sketch', text: 'sketch', selected: true },
    ])
    // The scene switcher is not a <select>; the only select left is language.
    assert.equal(h.container.querySelectorAll('.dsh-exc-bar select').length, 1)
    assert.equal(h.container.querySelector('.dsh-exc-bar select').getAttribute('aria-label'), 'lang.label')
    assert.equal(h.container.querySelector('.dsh-exc-bar').getAttribute('role'), null)
    assert.ok([...h.container.querySelectorAll('.dsh-exc-bar select')].every((select) => ![...select.options].some((option) => option.value === 'diagram' || option.value === 'sketch')))

    await h.clickTab('diagram')
    await h.flush(30)
    assert.deepEqual(h.state.mounts.at(-1), { mount: 2, elements: ['d1'] })
    assert.deepEqual(h.tabs().map((tab) => [tab.slug, tab.selected]), [['diagram', true], ['sketch', false]])
    assert.equal(h.state.activeReports.at(-1).slug, 'diagram')
    assert.ok(h.state.requests.some((request) => request.path === '/excalidraw/api/scene' && request.url.searchParams.get('slug') === 'diagram'))
  } finally {
    await h.dispose()
  }
})

test('only a non-default saved scene exists: the tab loads that file instead of a phantom empty canvas', async () => {
  const h = harness({ scenes: [{ slug: 'diagram', elements: [{ id: 'd1' }], updatedAt: 20 }] })
  try {
    await h.render()
    await h.flush(30)
    assert.deepEqual(h.state.mounts, [{ mount: 1, elements: ['d1'] }])
    assert.deepEqual(h.tabs(), [{ slug: 'diagram', text: 'diagram', selected: true }])
    const paths = h.state.requests.filter((request) => request.path === '/excalidraw/api/scene').map((request) => request.url.searchParams.get('slug'))
    assert.deepEqual(paths, ['diagram'], 'the editor asks for the saved scene, never for a missing "architecture"')
    assert.equal(h.state.activeReports.at(-1).slug, 'diagram')
  } finally {
    await h.dispose()
  }
})

test('an empty workspace starts one unsaved draft tab, and the first edit creates its scene', async () => {
  const h = harness({ scenes: [] })
  try {
    await h.render()
    await h.flush(30)
    assert.deepEqual(h.tabs(), [{ slug: 'architecture', text: 'scene.draft', selected: true }])
    assert.deepEqual(h.state.mounts, [{ mount: 1, elements: [] }])
    assert.equal(h.state.saves.length, 0)
    await h.userEdit([{ id: 'first-stroke' }])
    assert.equal(h.state.saves.length, 0, 'autosave is debounced')
    await h.flush(800)
    assert.equal(h.state.saves.length, 1)
    assert.equal(h.state.saves[0].slug, 'architecture')
    assert.deepEqual(h.state.saves[0].elements.map((element) => element.id), ['first-stroke'])
    assert.deepEqual(h.tabs().map((tab) => [tab.slug, tab.text]), [['architecture', 'architecture']])
  } finally {
    await h.dispose()
  }
})

test('tab navigation params and a new focus pointer switch the already-open editor', async () => {
  const h = harness({
    pollMs: 30,
    scenes: [
      { slug: 'architecture', elements: [{ id: 'a1' }], updatedAt: 10 },
      { slug: 'diagram', elements: [{ id: 'd1' }], updatedAt: 20 },
    ],
    focus: { sessionId: 's1', at: 5, slug: 'diagram' },
  })
  try {
    await h.render()
    await h.flush(30)
    assert.deepEqual(h.state.mounts.at(-1).elements, ['d1'])
    // The first poll fires after the fixed 1500 ms start-up delay, then uses
    // the host's pollMs. Wait for it so the mounted focus is the baseline.
    await h.flush(1580)
    assert.deepEqual(h.state.mounts.at(-1).elements, ['d1'], 'the focus already on disk at mount is history, not a request')

    // openTab on the already-open page: new navigation revision + slug.
    h.state.tab = { id: 'tab-1', title: 'Excalidraw', contentId: 'sidebar://excalidraw', navigation: { address: 'sidebar://excalidraw', params: { slug: 'architecture' }, revision: 1 } }
    await h.render()
    await h.flush(40)
    assert.deepEqual(h.state.mounts.at(-1).elements, ['a1'])
    assert.equal(h.tabs().find((tab) => tab.selected).slug, 'architecture')

    // A later focus pointer (excalidraw_open's handshake) while already open.
    h.state.focus = { sessionId: 's1', at: 7, slug: 'diagram' }
    await h.flush(120)
    assert.deepEqual(h.state.mounts.at(-1).elements, ['d1'])
    assert.equal(h.tabs().find((tab) => tab.selected).slug, 'diagram')
    assert.ok(h.state.requests.some((request) => request.path === '/excalidraw/api/scene' && request.url.searchParams.get('slug') === 'diagram'))
  } finally {
    await h.dispose()
  }
})

test('creating a scene with a taken name picks a free slug and never overwrites the old one', async () => {
  const h = harness({ scenes: [{ slug: 'diagram', elements: [{ id: 'original' }], updatedAt: 20 }] })
  try {
    await h.render()
    await h.flush(30)
    // Another tab or agent creates "diagram-2" after this tab's list was fetched.
    h.state.scenes.set('diagram-2', { slug: 'diagram-2', name: 'Other tab', updatedAt: 50, elements: [{ id: 'other-tab' }] })
    const newButton = h.container.querySelector('.dsh-exc-bar button[title="new"]')
    assert.ok(newButton !== null)
    await h.act(async () => { newButton.click() })
    const input = h.container.querySelector('.dsh-exc-input')
    assert.ok(input !== null)
    await h.setInput(input, 'diagram')
    await h.act(async () => { h.buttonWithText('create').click() })
    await h.flush(30)
    assert.equal(h.state.saves.length, 1)
    assert.deepEqual(h.state.saveAttempts.map((entry) => [entry.slug, entry.create]), [['diagram-2', true], ['diagram-3', true]])
    assert.equal(h.state.saves[0].slug, 'diagram-3')
    assert.deepEqual(h.state.scenes.get('diagram').elements.map((element) => element.id), ['original'])
    assert.deepEqual(h.state.scenes.get('diagram-2').elements.map((element) => element.id), ['other-tab'], 'a racer created slug is never overwritten')
    assert.deepEqual(h.tabs().map((tab) => [tab.slug, tab.selected]), [['diagram', false], ['diagram-2', false], ['diagram-3', true]])
    assert.deepEqual(h.state.mounts.at(-1).elements, [])
  } finally {
    await h.dispose()
  }
})

test('switching tabs flushes unsaved edits to the scene they belong to before loading the next one', async () => {
  const h = harness({ scenes: [
    { slug: 'architecture', elements: [{ id: 'a1' }], updatedAt: 10 },
    { slug: 'diagram', elements: [{ id: 'd1' }], updatedAt: 20 },
  ] })
  try {
    await h.render()
    await h.flush(30)
    await h.userEdit([{ id: 'd1' }, { id: 'd2' }])
    assert.equal(h.container.querySelector('.dsh-exc-status')?.textContent, 'dirty')
    await h.clickTab('architecture')
    await h.flush(40)
    assert.equal(h.state.saves.length, 1)
    assert.equal(h.state.saves[0].slug, 'diagram')
    assert.deepEqual(h.state.saves[0].elements.map((element) => element.id), ['d1', 'd2'])
    assert.deepEqual(h.state.scenes.get('diagram').elements.map((element) => element.id), ['d1', 'd2'])
    assert.deepEqual(h.state.mounts.at(-1).elements, ['a1'])
    assert.equal(h.tabs().find((tab) => tab.selected).slug, 'architecture')
  } finally {
    await h.dispose()
  }
})

test('a .excalidraw file opened from the file tree edits that file in place and refuses to clobber external changes', async () => {
  const filePath = 'C:/work/diagrams/backup.excalidraw'
  const address = 'dsh-resource://file/session/s1/C%3A/work/diagrams/backup.excalidraw'
  const h = harness({
    pollMs: 40,
    tab: { id: 'tab-file', title: 'backup.excalidraw', contentId: address, navigation: { address, params: {}, revision: 1 } },
    files: [{ path: filePath, etag: '"file-etag-0"', scene: [{ id: 'f1' }], appState: { viewBackgroundColor: '#ffffff' }, files: {} }],
  })
  try {
    await h.render()
    await h.flush(40)
    assert.equal(h.container.querySelector('.dsh-exc-filechip')?.textContent, 'backup.excalidraw')
    assert.equal(h.container.querySelectorAll('[role="tab"]').length, 0, 'a workspace file is not one of the scene-library tabs')
    assert.deepEqual(h.state.mounts, [{ mount: 1, elements: ['f1'] }])
    assert.ok(h.state.fileGets.some((entry) => entry.path === filePath && entry.meta === false))
    assert.equal(h.state.activeReports.at(-1).file, filePath, 'the file-backed tab reports its file for excalidraw_current')

    // Autosave writes back to the same file with the ETag it opened.
    await h.userEdit([{ id: 'f1' }, { id: 'f2' }])
    await h.flush(820)
    assert.equal(h.state.fileSaves.length, 1)
    assert.equal(h.state.fileSaves[0].path, filePath)
    assert.equal(h.state.fileSaves[0].base, '"file-etag-0"')
    assert.deepEqual(h.state.files.get(filePath).scene.map((element) => element.id), ['f1', 'f2'])
    assert.equal(h.container.querySelector('.dsh-exc-status'), null, 'a clean saved tab shows no status banner')

    // An external rewrite while this tab has unsaved strokes: the poll raises
    // the banner, the autosave gets 409 and the external bytes stay untouched.
    await h.userEdit([{ id: 'f1' }, { id: 'f2' }, { id: 'f3' }])
    const file = h.state.files.get(filePath)
    file.scene = [{ id: 'external' }]
    file.etag = '"file-etag-external"'
    file.files = { img1: { mimeType: 'image/png', id: 'img1', dataURL: 'data:image/png;base64,AA==' } }
    file.appState = { viewBackgroundColor: '#f7f4ed' }
    await h.flush(850)
    assert.ok(h.state.fileSaves.length >= 2)
    assert.ok(h.state.fileSaves.slice(1).every((entry) => entry.base !== '"file-etag-external"'), 'no save may use the unseen external ETag as its base')
    assert.deepEqual(h.state.files.get(filePath).scene.map((element) => element.id), ['external'], 'the external file is not overwritten')
    const banner = h.container.querySelector('.dsh-exc-banner')
    assert.ok(banner !== null, 'the conflict banner is visible')
    assert.ok(banner.textContent.includes('file.changed'))

    // Reloading adopts the external version and makes it the new clean base.
    const mountsBeforeReload = h.state.mounts.length
    await h.act(async () => { h.buttonWithText('file.reload').click() })
    await h.flush(60)
    assert.equal(h.container.querySelector('.dsh-exc-banner'), null)
    assert.deepEqual(h.state.canvasElements.map((element) => element.id), ['external'])
    assert.ok(h.state.mounts.length > mountsBeforeReload, 'adopting a document with changed files/appState remounts the editor')
    assert.ok(h.state.activeEditor.props.initialData.files.img1 !== undefined, 'embedded files survive the external reload')
    assert.equal(h.state.activeEditor.props.initialData.appState.viewBackgroundColor, '#f7f4ed', 'appState survives the external reload')
    const savesBefore = h.state.fileSaves.length
    await h.userEdit([{ id: 'external' }, { id: 'edited-again' }])
    await h.flush(820)
    assert.ok(h.state.fileSaves.length > savesBefore)
    assert.equal(h.state.fileSaves.at(-1).base, '"file-etag-external"')
    assert.ok(h.state.fileSaves.at(-1).files.img1 !== undefined, 'the next autosave keeps the adopted embedded file')
    assert.equal(h.state.fileSaves.at(-1).appState.viewBackgroundColor, '#f7f4ed')
    assert.deepEqual(h.state.files.get(filePath).scene.map((element) => element.id), ['external', 'edited-again'])
  } finally {
    await h.dispose()
  }
})

test('a failed first scene read shows an error with retry and never creates an empty draft that could overwrite the saved scene', async () => {
  const h = harness({ scenes: [
    { slug: 'architecture', elements: [{ id: 'orig' }], updatedAt: 10 },
    { slug: 'newer', elements: [{ id: 'fresh' }], updatedAt: 20 },
  ] })
  try {
    h.state.failSceneGets = 1
    await h.render()
    await h.flush(40)
    assert.equal(h.state.mounts.length, 0, 'no canvas is mounted from an unread scene')
    const hint = h.container.querySelector('.dsh-exc-hint-error')
    assert.ok(hint !== null)
    assert.ok(hint.textContent.includes('load.failed'))
    assert.equal(h.state.saves.length, 0)
    assert.deepEqual(h.state.scenes.get('architecture').elements.map((element) => element.id), ['orig'])

    const retry = h.buttonWithText('retry')
    assert.ok(retry !== null, 'the error banner offers a retry')
    await h.act(async () => { retry.click() })
    await h.flush(40)
    assert.deepEqual(h.state.mounts, [{ mount: 1, elements: ['fresh'] }])
    assert.equal(h.container.querySelector('.dsh-exc-hint-error'), null)
    assert.equal(h.container.querySelector('.dsh-exc-problem'), null)
    assert.equal(h.state.saves.length, 0)
  } finally {
    await h.dispose()
  }
})

test('a file-backed tab that fails to load shows an error with retry instead of loading forever', async () => {
  const filePath = 'C:/work/broken-then-fine.excalidraw'
  const address = 'dsh-resource://file/session/other-session/C%3A/work/broken-then-fine.excalidraw'
  const h = harness({
    tab: { id: 'tab-file', title: 'broken-then-fine.excalidraw', contentId: address, navigation: { address, params: {}, revision: 1 } },
    files: [{ path: filePath, etag: '"file-etag-0"', scene: [{ id: 'f1' }] }],
  })
  try {
    h.state.failFileGets = 1
    await h.render()
    await h.flush(40)
    assert.equal(h.state.mounts.length, 0)
    const hint = h.container.querySelector('.dsh-exc-hint-error')
    assert.ok(hint !== null)
    assert.ok(hint.textContent.includes('load.failed'))
    assert.ok(!h.text().includes('loading'), 'the error state must not still read as loading')
    const retry = h.buttonWithText('retry')
    assert.ok(retry !== null)
    await h.act(async () => { retry.click() })
    await h.flush(40)
    assert.deepEqual(h.state.mounts, [{ mount: 1, elements: ['f1'] }])
    assert.equal(h.container.querySelector('.dsh-exc-hint-error'), null)

    // The session named by the resource address is authoritative for /file;
    // the tab's own conversation still receives the active report.
    const fileRequests = h.state.requests.filter((request) => request.path === '/excalidraw/api/file' && request.method === 'GET')
    assert.ok(fileRequests.length >= 2)
    assert.ok(fileRequests.every((request) => request.url.searchParams.get('session') === 'other-session'))
    assert.equal(h.state.activeReports.at(-1).session, 's1')
    assert.equal(h.state.activeReports.at(-1).file, filePath)
    assert.equal(h.state.activeReports.at(-1).fileSessionId, 'other-session')
  } finally {
    await h.dispose()
  }
})
