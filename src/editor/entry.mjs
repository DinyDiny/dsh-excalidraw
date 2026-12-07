/**
 * The Excalidraw library, and nothing else.
 *
 * The build bundles this file into the plugin's client bundle and the editor
 * tab materialises it on first render (`createEditorPlugin({ load })`), so a
 * page that never opens the tab never initialises Excalidraw, and a Node test
 * harness can load the bundle without a DOM.
 */
import { Excalidraw, MainMenu, getSceneVersion, serializeAsJSON } from '@excalidraw/excalidraw'

export { Excalidraw, MainMenu, getSceneVersion, serializeAsJSON }
