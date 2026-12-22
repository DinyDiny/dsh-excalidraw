/**
 * Which scene each conversation is showing in the editor tab.
 *
 * The browser half reports its selection through `POST /excalidraw/api/active`,
 * and `excalidraw_current` reads it back, so the agent never has to guess the
 * user's drawing from file timestamps.
 *
 * The registry is deliberately in memory: a host restart loses it, and every
 * mounted editor re-reports on mount, so there is nothing to persist or
 * reconcile.
 */

/**
 * @param {{now?: () => number}} [options]
 */
export function createActiveSceneRegistry({ now = Date.now } = {}) {
  const bySession = new Map()

  return {
    /**
     * Record the scene one conversation's editor is showing.
     *
     * @param {string} sessionId
     * @param {{slug?: string, name?: string, file?: string, fileSessionId?: string}} entry
     * @returns {{slug: string, name: string, file?: string, fileSessionId?: string, at: number} | undefined}
     */
    report(sessionId, entry) {
      if (typeof sessionId !== 'string' || sessionId === '') return undefined
      const slug = typeof entry?.slug === 'string' ? entry.slug : ''
      const file = typeof entry?.file === 'string' && entry.file !== '' ? entry.file : undefined
      const fileSessionId = typeof entry?.fileSessionId === 'string' && entry.fileSessionId !== '' ? entry.fileSessionId : undefined
      if (slug === '' && file === undefined) return undefined
      const name = typeof entry?.name === 'string' && entry.name !== '' ? entry.name : (slug !== '' ? slug : file)
      const record = file === undefined
        ? { slug, name, at: now() }
        : { slug, name, file, ...(fileSessionId === undefined ? {} : { fileSessionId }), at: now() }
      bySession.set(sessionId, record)
      return record
    },

    /** @param {string} sessionId */
    get(sessionId) {
      return typeof sessionId === 'string' ? bySession.get(sessionId) : undefined
    },

    /** @param {string} sessionId */
    forget(sessionId) {
      bySession.delete(sessionId)
    },

    clear() {
      bySession.clear()
    },

    get size() {
      return bySession.size
    },
  }
}
